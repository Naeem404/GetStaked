-- Photos are private. Friends and pool mates see squares, not photos.
--
-- Before this, proof-images was a public bucket: anyone with a link could open a photo,
-- and any signed-in player could list everybody's. Now a photo can be opened by the
-- player who took it, and by a person who has been asked to decide on it.
--
-- Deletes no rows. Safe to run more than once. Run after 20261224000000.

begin;

-- 1. Who can open a photo ----------------------------------------------------------

update storage.buckets set public = false where id = 'proof-images';

-- proofs.image_url holds the path in the bucket. Older rows hold the whole public link.
create or replace function public.can_open_photo(p_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select split_part(p_path, '/', 1) = auth.uid()::text
    or exists (
      select 1 from proof_reviews r
      join proofs f on f.id = r.proof_id
      where r.status = 'pending' and f.user_id::text = split_part(p_path, '/', 1)
        and (f.image_url = p_path or split_part(f.image_url, '/proof-images/', 2) = p_path)
        and can_decide_review(r.id)
    );
$$;

do $$
declare
  p record;
begin
  -- The old rules go, whatever they were called.
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT'
      and qual like '%proof-images%'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('proofs', 'proof_reviews') and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "proof photos: own or asked to decide" on storage.objects
  for select to authenticated
  using (bucket_id = 'proof-images' and public.can_open_photo(name));

create policy "proofs: own" on public.proofs
  for select to authenticated using (user_id = auth.uid());

alter table public.proof_reviews enable row level security;
create policy "reviews: own or asked" on public.proof_reviews
  for select to authenticated using (user_id = auth.uid() or reviewer_id = auth.uid());

-- 2. One green square per habit per day --------------------------------------------

create or replace function public.stop_second_photo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists (
    select 1 from proofs
    where member_id = new.member_id and proof_date = new.proof_date and status = 'approved'
  ) then
    raise exception 'Today already counts' using errcode = 'P0001', hint = 'already_done';
  end if;
  return new;
end;
$$;

-- Triggers run in name order, so this one sees the day proofs_start_pending filled in.
drop trigger if exists proofs_stop_second on public.proofs;
create trigger proofs_stop_second before insert on public.proofs
  for each row execute function public.stop_second_photo();

-- A new photo takes the place of one still waiting, so nobody is asked about both.
create or replace function public.replace_waiting_photo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return null;
  end if;
  with old as (
    update proofs set status = 'rejected', ai_reasoning = 'Replaced by a newer photo', verified_at = now()
    where member_id = new.member_id and proof_date = new.proof_date and status = 'pending' and id <> new.id
    returning id
  )
  update proof_reviews set status = 'rejected', reviewed_at = now()
  where status = 'pending' and proof_id in (select id from old);
  return null;
end;
$$;

drop trigger if exists proofs_replace_waiting on public.proofs;
create trigger proofs_replace_waiting after insert on public.proofs
  for each row execute function public.replace_waiting_photo();

-- 3. Who has posted today ----------------------------------------------------------

create or replace function public.friends_today()
returns table (
  user_id uuid, name text, avatar_url text, streak int, posted boolean,
  last_pool text, last_at timestamptz
) language sql stable security definer set search_path = public as $$
  select p.id, p.display_name::text, p.avatar_url::text,
    -- A stored streak is only right until a day is missed.
    case when exists (
      select 1 from daily_habits d
      where d.user_id = p.id and d.proofs_count > 0 and d.habit_date >= local_day(p.id) - 1
    ) then coalesce(p.current_streak, 0) else 0 end,
    exists (
      select 1 from daily_habits d
      where d.user_id = p.id and d.proofs_count > 0 and d.habit_date = local_day(p.id)
    ),
    latest.pool, latest.at
  from (
    select distinct case when requester_id = auth.uid() then addressee_id else requester_id end as id
    from friendships
    where status::text = 'accepted' and auth.uid() in (requester_id, addressee_id)
  ) f
  join profiles p on p.id = f.id
  left join lateral (
    -- A private pool's name stays inside that pool.
    select case when pl.is_private then null else pl.name::text end as pool, x.submitted_at as at
    from proofs x left join pools pl on pl.id = x.pool_id
    where x.user_id = p.id and x.status = 'approved'
    order by x.submitted_at desc nulls last limit 1
  ) latest on true
  order by 4 desc, 2;
$$;

revoke execute on function public.can_open_photo(text) from public, anon;
revoke execute on function public.friends_today() from public, anon;
grant execute on function public.can_open_photo(text) to authenticated;
grant execute on function public.friends_today() to authenticated;

commit;
