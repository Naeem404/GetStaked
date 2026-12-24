-- A photo only counts once the AI or another person has said so.
--
-- Before this, any signed-in player could approve their own photo, either by
-- calling process_proof_verification or by editing their own rows. Now the only
-- ways to a green square are the verify-proof function (service role) and
-- decide_proof_review, called by somebody else.
--
-- A photo nobody has decided on yet stays 'pending'. It has an open row in
-- proof_reviews when it is a person's turn to decide.
--
-- Deletes no rows. Safe to run more than once.

begin;

-- 1. Days follow the player's own clock ------------------------------------------

alter table public.profiles add column if not exists timezone text;

create or replace function public.local_day(p_user_id uuid)
returns date language plpgsql stable security definer set search_path = public as $$
declare
  v_zone text;
begin
  select timezone into v_zone from profiles where id = p_user_id;
  return (now() at time zone coalesce(v_zone, 'UTC'))::date;
exception when invalid_parameter_value then
  return (now() at time zone 'UTC')::date;
end;
$$;

-- 2. New rows start undecided, whatever the app sends ------------------------------

create or replace function public.start_proof_pending()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Only players are held to this. Seeds and the service role have no auth.uid().
  if auth.uid() is null then
    return new;
  end if;

  if not exists (
    select 1 from pool_members
    where id = new.member_id and user_id = new.user_id and pool_id = new.pool_id
      and status = 'active'
  ) then
    raise exception 'You are not in this pool' using errcode = '42501';
  end if;

  new.status := 'pending';
  new.ai_confidence := null;
  new.ai_reasoning := null;
  new.ai_flags := null;
  new.verified_at := null;
  new.submitted_at := now();
  new.created_at := now();
  new.proof_date := local_day(new.user_id);
  return new;
end;
$$;

drop trigger if exists proofs_start_pending on public.proofs;
create trigger proofs_start_pending before insert on public.proofs
  for each row execute function public.start_proof_pending();

create or replace function public.start_member_at_zero()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  new.status := 'active';
  new.current_streak := 0;
  new.best_streak := 0;
  new.days_completed := 0;
  new.days_missed := 0;
  new.total_proofs := 0;
  new.last_proof_date := null;
  new.winnings := 0;
  new.staked_amount := 0;
  new.payout_tx_signature := null;
  new.completed_at := null;
  new.failed_at := null;
  new.joined_at := now();
  return new;
end;
$$;

drop trigger if exists members_start_at_zero on public.pool_members;
create trigger members_start_at_zero before insert on public.pool_members
  for each row execute function public.start_member_at_zero();

-- 3. Players can't edit results ----------------------------------------------------

do $$
declare
  p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and (
      (tablename in ('proofs', 'pool_members') and cmd in ('UPDATE', 'ALL'))
      or (tablename in ('daily_habits', 'proof_reviews') and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL'))
    )
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

revoke update, truncate on public.proofs, public.pool_members from anon, authenticated;
revoke insert, update, delete, truncate on public.daily_habits, public.proof_reviews from anon, authenticated;

-- 4. Streaks -----------------------------------------------------------------------

create or replace function public.calculate_global_streak(p_user_id uuid)
returns table(current_streak int, best_streak int)
language plpgsql security definer set search_path = public as $$
declare
  v_today date := local_day(p_user_id);
  v_current int;
  v_best int;
begin
  -- Days in a row share the same (date - position), so each run is one group.
  with runs as (
    select max(d.habit_date) as last_day, count(*)::int as len
    from (
      select habit_date, habit_date - (row_number() over (order by habit_date))::int as run
      from daily_habits
      where user_id = p_user_id and proofs_count > 0
    ) d
    group by d.run
  )
  select coalesce(max(len) filter (where last_day >= v_today - 1), 0), coalesce(max(len), 0)
  into v_current, v_best
  from runs;

  update profiles set
    current_streak = v_current,
    best_streak = greatest(coalesce(profiles.best_streak, 0), v_best),
    updated_at = now()
  where id = p_user_id;

  return query select v_current, v_best;
end;
$$;

create or replace function public.check_missed_proofs()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_member record;
begin
  for v_member in
    select id, user_id from pool_members
    where status = 'active' and current_streak > 0
      and (last_proof_date is null or last_proof_date < local_day(user_id) - 1)
  loop
    update pool_members set current_streak = 0 where id = v_member.id;
    perform calculate_global_streak(v_member.user_id);
  end loop;
end;
$$;

-- 5. The one place a photo is decided ----------------------------------------------

-- Every older version goes, whatever its arguments, or it would stay callable beside
-- the new one. The review functions trusted a reviewer id sent by the caller.
do $$
declare
  f record;
begin
  for f in
    select oid::regprocedure as sig, proname from pg_proc
    where pronamespace = 'public'::regnamespace and proname in (
      'process_proof_verification', 'approve_proof_review', 'reject_proof_review',
      'resolve_proof_review', 'get_pending_reviews', 'settle_pool'
    )
  loop
    if f.proname = 'settle_pool' then
      execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    else
      execute format('drop function %s', f.sig);
    end if;
  end loop;
end $$;

create or replace function public.process_proof_verification(
  p_proof_id uuid,
  p_status text,
  p_confidence float,
  p_reasoning text,
  p_flags jsonb default '[]'::jsonb
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_proof proofs%rowtype;
  v_member pool_members%rowtype;
  v_day date;
  v_new_day boolean;
  v_streak int;
begin
  if p_status not in ('approved', 'rejected') then
    raise exception 'A photo is either approved or rejected, not %', p_status;
  end if;

  select * into v_proof from proofs where id = p_proof_id for update;
  if not found then
    raise exception 'Proof not found: %', p_proof_id;
  end if;
  -- First decision wins. A repeat must not add a second day.
  if v_proof.status in ('approved', 'rejected') then
    return;
  end if;

  update proofs set
    status = p_status::proof_status,
    ai_confidence = coalesce(p_confidence, ai_confidence),
    ai_reasoning = p_reasoning,
    ai_flags = p_flags,
    verified_at = now()
  where id = p_proof_id;

  update proof_reviews set status = p_status, reviewed_at = now()
  where proof_id = p_proof_id and status = 'pending';

  if p_status = 'rejected' then
    insert into activity_log (user_id, pool_id, action, description)
    values (v_proof.user_id, v_proof.pool_id, 'proof_rejected', 'Proof rejected: ' || coalesce(p_reasoning, ''));
    return;
  end if;

  -- Count it for the day it was taken, which can be before the day a friend answers.
  v_day := coalesce(v_proof.proof_date, v_proof.created_at::date, local_day(v_proof.user_id));

  select * into v_member from pool_members where id = v_proof.member_id for update;
  if found then
    v_new_day := not exists (
      select 1 from proofs
      where member_id = v_member.id and status = 'approved' and proof_date = v_day and id <> p_proof_id
    );
    if v_member.last_proof_date is null or v_day > v_member.last_proof_date then
      v_streak := case when v_member.last_proof_date = v_day - 1
        then coalesce(v_member.current_streak, 0) + 1 else 1 end;
    else
      -- An older day was filled in: it may join two runs together.
      with recursive back as (
        select v_member.last_proof_date as day, 1 as len
        union all
        select b.day - 1, b.len + 1 from back b
        where exists (
          select 1 from proofs
          where member_id = v_member.id and status = 'approved' and proof_date = b.day - 1
        )
      )
      select greatest(coalesce(v_member.current_streak, 0), max(len)) into v_streak from back;
    end if;

    update pool_members set
      last_proof_date = greatest(last_proof_date, v_day),
      current_streak = v_streak,
      best_streak = greatest(coalesce(best_streak, 0), v_streak),
      days_completed = coalesce(days_completed, 0) + case when v_new_day then 1 else 0 end,
      total_proofs = coalesce(total_proofs, 0) + 1
    where id = v_member.id;
  end if;

  insert into daily_habits (user_id, habit_date, proofs_count)
  values (v_proof.user_id, v_day, 1)
  on conflict (user_id, habit_date)
  do update set proofs_count = coalesce(daily_habits.proofs_count, 0) + 1;

  update profiles set
    total_proofs_submitted = coalesce(total_proofs_submitted, 0) + 1,
    total_proofs_verified = coalesce(total_proofs_verified, 0) + 1
  where id = v_proof.user_id;

  perform calculate_global_streak(v_proof.user_id);

  insert into activity_log (user_id, pool_id, action, description)
  values (v_proof.user_id, v_proof.pool_id, 'proof_verified', 'Proof approved');
end;
$$;

-- 6. Asking a person ---------------------------------------------------------------

-- Picks another active player in the pool, then a friend. With neither, the photo
-- waits with no name on it until someone who may answer turns up.
create or replace function public.queue_proof_review(
  p_proof_id uuid, p_confidence float default null, p_reasoning text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_proof proofs%rowtype;
  v_reviewer uuid;
  v_review uuid;
begin
  select * into v_proof from proofs where id = p_proof_id for update;
  if not found then
    raise exception 'Proof not found: %', p_proof_id;
  end if;
  if v_proof.status in ('approved', 'rejected') then
    return null;
  end if;

  select id into v_review from proof_reviews where proof_id = p_proof_id and status = 'pending' limit 1;
  if v_review is not null then
    update proof_reviews set
      ai_confidence = coalesce(p_confidence, ai_confidence),
      ai_reasoning = coalesce(p_reasoning, ai_reasoning)
    where id = v_review;
    return v_review;
  end if;

  select user_id into v_reviewer from pool_members
  where pool_id = v_proof.pool_id and status = 'active' and user_id <> v_proof.user_id
  order by random() limit 1;

  if v_reviewer is null then
    select case when requester_id = v_proof.user_id then addressee_id else requester_id end
    into v_reviewer from friendships
    where status::text = 'accepted' and v_proof.user_id in (requester_id, addressee_id)
    order by random() limit 1;
  end if;

  insert into proof_reviews (proof_id, pool_id, user_id, reviewer_id, status, ai_confidence, ai_reasoning)
  values (p_proof_id, v_proof.pool_id, v_proof.user_id, v_reviewer, 'pending', p_confidence, p_reasoning)
  returning id into v_review;
  return v_review;
end;
$$;

-- The app calls this when it can't reach the AI check at all.
create or replace function public.request_proof_review(p_proof_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from proofs where id = p_proof_id and user_id = auth.uid()) then
    raise exception 'Not your photo' using errcode = '42501';
  end if;
  perform queue_proof_review(p_proof_id);
end;
$$;

-- The named reviewer can answer. Anyone else in the pool, or a friend, can too when
-- nobody was named or the named person hasn't answered in 12 hours. Never the player.
create or replace function public.can_decide_review(p_review_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from proof_reviews r
    where r.id = p_review_id and r.status = 'pending' and r.user_id <> auth.uid() and (
      r.reviewer_id = auth.uid()
      or (
        (r.reviewer_id is null or r.created_at < now() - interval '12 hours')
        and (
          exists (select 1 from pool_members m
            where m.pool_id = r.pool_id and m.user_id = auth.uid() and m.status = 'active')
          or exists (select 1 from friendships f
            where f.status::text = 'accepted'
              and ((f.requester_id = auth.uid() and f.addressee_id = r.user_id)
                or (f.addressee_id = auth.uid() and f.requester_id = r.user_id)))
        )
      )
    )
  );
$$;

create or replace function public.decide_proof_review(p_review_id uuid, p_counts boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_proof uuid;
begin
  if not coalesce(can_decide_review(p_review_id), false) then
    raise exception 'This one isn''t yours to decide' using errcode = '42501';
  end if;
  update proof_reviews set reviewer_id = auth.uid()
  where id = p_review_id returning proof_id into v_proof;
  perform process_proof_verification(
    v_proof,
    case when p_counts then 'approved' else 'rejected' end,
    null,
    case when p_counts then 'Approved by a friend' else 'A friend said it doesn''t count' end
  );
end;
$$;

create or replace function public.get_reviews_waiting()
returns table (
  review_id uuid, proof_id uuid, user_id uuid, player_name text, pool_name text,
  proof_description text, image_url text, created_at timestamptz
) language sql stable security definer set search_path = public as $$
  select r.id, r.proof_id, r.user_id, pr.display_name::text, p.name::text,
    p.proof_description::text, f.image_url::text, r.created_at
  from proof_reviews r
  join proofs f on f.id = r.proof_id
  join profiles pr on pr.id = r.user_id
  left join pools p on p.id = r.pool_id
  where r.status = 'pending' and can_decide_review(r.id)
  order by r.created_at;
$$;

-- 7. Who may call what -------------------------------------------------------------

revoke execute on function public.process_proof_verification(uuid, text, float, text, jsonb) from public, anon, authenticated;
revoke execute on function public.queue_proof_review(uuid, float, text) from public, anon, authenticated;
revoke execute on function public.check_missed_proofs() from public, anon;
revoke execute on function public.request_proof_review(uuid) from public, anon;
revoke execute on function public.decide_proof_review(uuid, boolean) from public, anon;
revoke execute on function public.can_decide_review(uuid) from public, anon;
revoke execute on function public.get_reviews_waiting() from public, anon;
revoke execute on function public.local_day(uuid) from public, anon;

grant execute on function public.process_proof_verification(uuid, text, float, text, jsonb) to service_role;
grant execute on function public.queue_proof_review(uuid, float, text) to service_role;
grant execute on function public.check_missed_proofs() to authenticated, service_role;
grant execute on function public.request_proof_review(uuid) to authenticated;
grant execute on function public.decide_proof_review(uuid, boolean) to authenticated;
grant execute on function public.can_decide_review(uuid) to authenticated;
grant execute on function public.get_reviews_waiting() to authenticated;
grant execute on function public.local_day(uuid) to authenticated, service_role;

commit;
