-- Photos that were used before, and limits on spam.
--
-- verify-proof takes two fingerprints of every photo: one of the exact file, and one of
-- roughly what the picture looks like. The same file twice is turned down. A picture that
-- looks nearly the same goes to a person, who sees both.
--
-- Doesn't need 20261230000000. Deletes no rows. Safe to run more than once.
-- Run after 20261229000000.

begin;

-- 1. Fingerprints ------------------------------------------------------------------

create table if not exists public.photo_prints (
  proof_id uuid primary key references public.proofs (id) on delete cascade,
  user_id uuid not null,
  pool_id uuid not null,
  day date,
  file_hash text not null,
  -- Null when the picture is too plain to compare, like a photo of the dark.
  look bit(64),
  -- The earlier photo this one looks like.
  twin_id uuid references public.proofs (id) on delete set null,
  ai_checks int not null default 0,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists photo_prints_file on public.photo_prints (file_hash);
create index if not exists photo_prints_player on public.photo_prints (user_id);
create index if not exists photo_prints_pool on public.photo_prints (pool_id);

-- No policies, so only the functions here and the service role can read it.
alter table public.photo_prints enable row level security;
revoke all on public.photo_prints from anon, authenticated;
grant all on public.photo_prints to service_role;

-- Says what to do with a photo before the AI sees it:
--   used   the same file was sent before
--   near   it looks like an earlier photo of theirs, or one from this pool
--   spent  the AI has already been asked three times
--   new    ask the AI (this counts as one of the three)
create or replace function public.check_photo_print(p_proof_id uuid, p_file_hash text, p_look text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_proof proofs%rowtype;
  v_print photo_prints%rowtype;
  v_twin uuid;
begin
  select * into v_proof from proofs where id = p_proof_id;
  if not found then
    raise exception 'Proof not found: %', p_proof_id;
  end if;

  -- The same file sent twice at once takes turns, so one of them is always the earlier.
  perform pg_advisory_xact_lock(hashtextextended('photo:' || p_file_hash, 0));
  insert into photo_prints (proof_id, user_id, pool_id, day, file_hash, look)
  values (p_proof_id, v_proof.user_id, v_proof.pool_id, v_proof.proof_date, p_file_hash, p_look::bit(64))
  on conflict (proof_id) do nothing;
  select * into v_print from photo_prints where proof_id = p_proof_id for update;

  if exists (
    select 1 from photo_prints o join proofs f on f.id = o.proof_id
    where o.file_hash = v_print.file_hash and o.proof_id <> p_proof_id and o.created_at < v_print.created_at
      -- "Send again" after a lost connection sends the same file for the same day. That's fine,
      -- unless the first one was turned down.
      and not (
        o.user_id = v_print.user_id and o.pool_id = v_print.pool_id and o.day = v_print.day
        and (f.status::text = 'pending' or f.ai_reasoning = 'Replaced by a newer photo')
      )
  ) then
    return 'used';
  end if;

  if v_print.look is not null then
    select o.proof_id into v_twin
    from photo_prints o join proofs f on f.id = o.proof_id
    where (o.user_id = v_print.user_id or o.pool_id = v_print.pool_id)
      and o.proof_id <> p_proof_id and o.created_at < v_print.created_at
      and f.status::text <> 'rejected'
      -- Several goes at the same thing on the same day look alike, and that's fine.
      and not (o.user_id = v_print.user_id and o.day = v_print.day)
      -- Out of 64. The same photo saved again is 0 to 10 apart, and different photos 20 or more.
      and bit_count(o.look # v_print.look) <= 10
    order by bit_count(o.look # v_print.look), o.created_at desc
    limit 1;
    if v_twin is not null then
      update photo_prints set twin_id = v_twin where proof_id = p_proof_id;
      return 'near';
    end if;
  end if;

  update photo_prints set ai_checks = ai_checks + 1 where proof_id = p_proof_id and ai_checks < 3;
  return case when found then 'new' else 'spent' end;
end;
$$;

-- The earlier photo, for the person deciding.
create or replace function public.get_review_twins()
returns table (review_id uuid, image_url text, day date, same_player boolean)
language sql stable security definer set search_path = public as $$
  select r.id, f.image_url::text, f.proof_date, f.user_id = r.user_id
  from proof_reviews r
  join photo_prints k on k.proof_id = r.proof_id
  join proofs f on f.id = k.twin_id
  where r.status = 'pending' and can_decide_review(r.id);
$$;

create or replace function public.can_open_twin(p_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from get_review_twins() t
    where t.image_url = p_path or split_part(t.image_url, '/proof-images/', 2) = p_path
  );
$$;

drop policy if exists "proof photos: the earlier one, when deciding" on storage.objects;
create policy "proof photos: the earlier one, when deciding" on storage.objects
  for select to authenticated
  using (bucket_id = 'proof-images' and public.can_open_twin(name));

-- 2. Counting ----------------------------------------------------------------------

create table if not exists public.use_counts (
  user_id uuid not null references auth.users (id) on delete cascade,
  what text not null,
  since timestamptz not null,
  used int not null,
  primary key (user_id, what)
);
alter table public.use_counts enable row level security;
revoke all on public.use_counts from anon, authenticated;
grant all on public.use_counts to service_role;

-- Uses one up. False when there are none left until the next hour or day starts (UTC).
create or replace function public.use_one(p_user_id uuid, p_what text, p_most int, p_every interval)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into use_counts as c (user_id, what, since, used)
  values (p_user_id, p_what, date_bin(p_every, now(), timestamptz '2000-01-01 00:00:00Z'), 1)
  on conflict (user_id, what) do update set
    used = case when c.since = excluded.since then c.used + 1 else 1 end,
    since = excluded.since
  where c.since <> excluded.since or c.used < p_most;
  return found;
end;
$$;

-- 3. Files: 30 a day ---------------------------------------------------------------

create or replace function public.can_send_file()
returns boolean language sql stable security definer set search_path = public as $$
  select count(*) < 30 from storage.objects
  where bucket_id = 'proof-images' and name like auth.uid()::text || '/%'
    and created_at >= date_trunc('day', now(), 'UTC');
$$;

-- The old rules go, whatever they were called. Players also can't swap or remove a file
-- once it's sent: it would change what a person is deciding on, and hide it from the count.
do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and cmd in ('INSERT', 'UPDATE', 'DELETE')
      and coalesce(qual, '') || coalesce(with_check, '') like '%proof-images%'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy "proof photos: send to your own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'proof-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.can_send_file()
  );

update storage.buckets set file_size_limit = 5242880 where id = 'proof-images';

-- 4. Friend requests: 20 a day, and no asking again after a no ---------------------

create table if not exists public.friend_refusals (
  said_no uuid not null references auth.users (id) on delete cascade,
  asker uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (said_no, asker)
);
alter table public.friend_refusals enable row level security;
revoke all on public.friend_refusals from anon, authenticated;
grant all on public.friend_refusals to service_role;

create or replace function public.refuse_friend(p_request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_asker uuid;
begin
  delete from friendships
  where id = p_request_id and addressee_id = auth.uid() and status::text = 'pending'
  returning requester_id into v_asker;
  if v_asker is null then
    raise exception 'That request is gone' using errcode = 'P0001';
  end if;
  insert into friend_refusals (said_no, asker) values (auth.uid(), v_asker) on conflict do nothing;
end;
$$;

create or replace function public.check_friend_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  new.status := 'pending';
  if new.requester_id = new.addressee_id then
    raise exception 'That''s you' using errcode = 'P0001';
  end if;
  -- One at a time for each pair, so two requests can't cross.
  perform pg_advisory_xact_lock(hashtextextended(
    least(new.requester_id, new.addressee_id)::text || greatest(new.requester_id, new.addressee_id)::text, 0
  ));
  -- After a no, the answer is the same as "already asked", so it doesn't give the no away.
  if exists (
    select 1 from friendships
    where (requester_id = new.requester_id and addressee_id = new.addressee_id)
      or (requester_id = new.addressee_id and addressee_id = new.requester_id)
  ) or exists (
    select 1 from friend_refusals where said_no = new.addressee_id and asker = new.requester_id
  ) then
    raise exception 'Already asked' using errcode = 'P0001', hint = 'already_asked';
  end if;
  if not use_one(auth.uid(), 'friend_request', 20, '1 day') then
    raise exception 'That was 20 requests today' using errcode = 'P0001', hint = 'too_many';
  end if;
  -- Whoever said no can change their mind by asking.
  delete from friend_refusals where said_no = new.requester_id and asker = new.addressee_id;
  return new;
end;
$$;

-- 5. Finding people: 60 searches an hour -------------------------------------------

create or replace function public.find_people(p_text text)
returns table (id uuid, display_name text, username text, avatar_url text, current_streak int)
language plpgsql security definer set search_path = public as $$
declare
  -- "_" and "%" mean "anything" to like, so they're taken as typed.
  v_like text := regexp_replace(btrim(coalesce(p_text, '')), '([\\%_])', '\\\1', 'g') || '%';
begin
  if auth.uid() is null then
    raise exception 'Log in first' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_text, ''))) < 2 then
    return;
  end if;
  if not use_one(auth.uid(), 'search', 60, '1 hour') then
    raise exception 'That was 60 searches this hour' using errcode = 'P0001', hint = 'too_many';
  end if;
  return query
    select p.id, p.display_name::text, p.username::text, p.avatar_url::text, coalesce(p.current_streak, 0)::int
    from profiles p
    where p.id <> auth.uid() and (p.username ilike v_like or p.display_name ilike v_like)
    order by p.username
    limit 8;
end;
$$;

-- 6. Private pools: 5 a day --------------------------------------------------------

create or replace function public.stop_sixth_pool()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not use_one(auth.uid(), 'private_pool', 5, '1 day') then
    raise exception 'That was five pools today' using errcode = 'P0001', hint = 'too_many';
  end if;
  return new;
end;
$$;

drop trigger if exists pools_five_a_day on public.pools;
create trigger pools_five_a_day before insert on public.pools
  for each row when (new.is_private) execute function public.stop_sixth_pool();

-- 7. Who may call what -------------------------------------------------------------

revoke execute on function public.check_photo_print(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.use_one(uuid, text, int, interval) from public, anon, authenticated;
revoke execute on function public.stop_sixth_pool() from public, anon, authenticated;
revoke execute on function public.check_friend_request() from public, anon, authenticated;
revoke execute on function public.get_review_twins() from public, anon;
revoke execute on function public.can_open_twin(text) from public, anon;
revoke execute on function public.can_send_file() from public, anon;
revoke execute on function public.refuse_friend(uuid) from public, anon;
revoke execute on function public.find_people(text) from public, anon;

grant execute on function public.check_photo_print(uuid, text, text) to service_role;
grant execute on function public.use_one(uuid, text, int, interval) to service_role;
grant execute on function public.get_review_twins() to authenticated;
grant execute on function public.can_open_twin(text) to authenticated;
grant execute on function public.can_send_file() to authenticated;
grant execute on function public.refuse_friend(uuid) to authenticated;
grant execute on function public.find_people(text) to authenticated;

commit;
