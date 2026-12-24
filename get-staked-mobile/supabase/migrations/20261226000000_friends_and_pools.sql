-- Free pools, private pools and friends.
--
-- Joining is free: nothing adds up a pot any more. A pool never takes more players than
-- max_players, which is also the most winners it can have. A private pool is seen and
-- joined only by the people in it and the people they invited.
--
-- Deletes no rows. The only rows it changes are profiles without a username, which get
-- one. Safe to run more than once. Run after 20261225000000.

begin;

-- 1. New columns -------------------------------------------------------------------

-- Who pays the reward. Empty means nobody does, and the app then promises none.
alter table public.pools add column if not exists sponsor_id uuid;
-- Which drawing and wording a private pool uses.
alter table public.pools add column if not exists habit text;
-- "Let the sponsor use my photos." Off unless the player turns it on.
alter table public.pool_members add column if not exists share_photos boolean not null default false;

-- 2. Who can see a pool ------------------------------------------------------------

create or replace function public.can_see_pool(p_pool_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
      select 1 from pools where id = p_pool_id and (is_private is not true or creator_id = auth.uid())
    )
    or exists (select 1 from pool_members where pool_id = p_pool_id and user_id = auth.uid())
    or exists (
      select 1 from pool_invites
      where pool_id = p_pool_id and invited_user_id = auth.uid() and status in ('pending', 'accepted')
    );
$$;

create or replace function public.are_friends(p_a uuid, p_b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from friendships
    where status::text = 'accepted'
      and ((requester_id = p_a and addressee_id = p_b) or (requester_id = p_b and addressee_id = p_a))
  );
$$;

create or replace function public.made_pool(p_pool_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from pools where id = p_pool_id and creator_id = auth.uid());
$$;

do $$
declare
  p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and (
      (tablename in ('pools', 'pool_members') and cmd in ('SELECT', 'ALL'))
      or (tablename = 'pools' and cmd = 'UPDATE')
      or (tablename = 'friendships' and cmd in ('INSERT', 'UPDATE', 'ALL'))
      or (tablename = 'pool_invites' and cmd in ('INSERT', 'UPDATE', 'ALL'))
    )
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- creator_id is checked here as well, because a pool being added isn't visible to the
-- function yet.
create policy "pools: public, or yours" on public.pools
  for select to authenticated
  using (is_private is not true or creator_id = auth.uid() or public.can_see_pool(id));

create policy "members: of pools you can see" on public.pool_members
  for select to authenticated
  using (user_id = auth.uid() or public.can_see_pool(pool_id));

-- 3. What a player can set on a pool -----------------------------------------------

create or replace function public.keep_pool_free()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  new.stake_amount := 0;
  new.pot_size := 0;
  new.current_players := 0;
  new.sponsor_id := null;
  new.is_hot := false;
  new.settled_at := null;
  new.max_players := least(greatest(new.max_players, 2), 50);
  if new.status not in ('waiting', 'active') then
    new.status := 'waiting';
  end if;
  return new;
end;
$$;

drop trigger if exists pools_keep_free on public.pools;
create trigger pools_keep_free before insert on public.pools
  for each row execute function public.keep_pool_free();

-- Nobody edits a pool once people can join it.
revoke update, delete, truncate on public.pools from anon, authenticated;

-- 4. Joining -----------------------------------------------------------------------

create or replace function public.check_room_in_pool()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pool pools%rowtype;
  v_players int;
begin
  -- Locks the pool, so two people can't take the last spot at once.
  select * into v_pool from pools where id = new.pool_id for update;
  if not found then
    raise exception 'That pool doesn''t exist' using errcode = 'P0001', hint = 'pool_closed';
  end if;

  -- Joining twice is left to the unique rule on the table.
  if exists (select 1 from pool_members where pool_id = new.pool_id and user_id = new.user_id) then
    return new;
  end if;

  if auth.uid() is not null then
    if v_pool.status not in ('waiting', 'active')
      or (v_pool.is_private and v_pool.ends_at < now()) then
      raise exception 'That pool is closed' using errcode = 'P0001', hint = 'pool_closed';
    end if;
    if v_pool.is_private and not can_see_pool(v_pool.id) then
      raise exception 'You need an invite to join' using errcode = '42501';
    end if;
  end if;

  select count(*) into v_players from pool_members
  where pool_id = new.pool_id and status in ('active', 'completed');
  if v_players >= v_pool.max_players then
    raise exception 'That pool is full' using errcode = 'P0001', hint = 'pool_full';
  end if;
  return new;
end;
$$;

drop trigger if exists members_check_room on public.pool_members;
create trigger members_check_room before insert on public.pool_members
  for each row execute function public.check_room_in_pool();

-- Counts the players instead of adding one, so the number can't drift. Takes the place
-- of the two triggers that also added everyone's stake to a pot.
create or replace function public.count_pool_players()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pool uuid := case when tg_op = 'DELETE' then old.pool_id else new.pool_id end;
  v_players int;
begin
  select count(*) into v_players from pool_members
  where pool_id = v_pool and status in ('active', 'completed');

  update pools set
    current_players = v_players,
    status = case when status = 'waiting' and v_players >= 2 then 'active' else status end,
    starts_at = case when status = 'waiting' and v_players >= 2 then now() else starts_at end,
    ends_at = case when status = 'waiting' and v_players >= 2
      then now() + make_interval(days => duration_days) else ends_at end,
    updated_at = now()
  where id = v_pool;
  return null;
end;
$$;

drop trigger if exists on_pool_member_join on public.pool_members;
drop trigger if exists on_pool_member_status_change on public.pool_members;
drop trigger if exists members_count_players on public.pool_members;
create trigger members_count_players after insert or delete or update of status on public.pool_members
  for each row execute function public.count_pool_players();

create or replace function public.set_share_photos(p_pool_id uuid, p_on boolean)
returns void language sql security definer set search_path = public as $$
  update pool_members set share_photos = coalesce(p_on, false)
  where pool_id = p_pool_id and user_id = auth.uid();
$$;

-- 5. Private pools and invites -----------------------------------------------------

create or replace function public.start_private_pool(
  p_name text, p_habit text, p_days int, p_friends uuid[]
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_friends uuid[];
  v_habit record;
  v_ends timestamptz;
  v_pool uuid;
begin
  if v_me is null then
    raise exception 'Log in first' using errcode = '42501';
  end if;
  if char_length(v_name) not between 1 and 40 then
    raise exception 'A name is 1 to 40 letters';
  end if;
  if p_days is null or p_days not in (7, 14, 21, 30) then
    raise exception 'A pool runs for 7, 14, 21 or 30 days';
  end if;

  select array_agg(distinct f) into v_friends from unnest(p_friends) f where f is not null;
  if coalesce(cardinality(v_friends), 0) not between 1 and 49 then
    raise exception 'Invite at least one friend';
  end if;
  if exists (select 1 from unnest(v_friends) f where not are_friends(v_me, f)) then
    raise exception 'You can only invite friends' using errcode = '42501';
  end if;

  -- proof_description is what the AI check looks for.
  select * into v_habit from (values
    ('gym', 'fitness', '5x_week', 'Go to the gym five times a week.', 'You at the gym, or the gym equipment you are using.'),
    ('read', 'education', 'daily', 'Read 30 pages every day.', 'The book or page you are reading, or your reading app.'),
    ('run', 'fitness', 'daily', 'Go for a run every day.', 'You on your run, or your running app showing today''s run.'),
    ('sketch', 'creative', 'daily', 'Draw something new every day.', 'Today''s sketch, with today''s date written on it.'),
    ('water', 'health', 'daily', 'Drink 8 glasses of water a day.', 'Your water bottle or glass, or your water tracking app.'),
    ('shower', 'wellness', 'daily', 'Take a cold shower every morning.', 'The running shower. No people needed.')
  ) h (key, category, frequency, about, proof)
  where h.key = p_habit;
  if not found then
    raise exception 'Pick a habit';
  end if;

  -- Today is day 1, so it ends at midnight after the last day.
  begin
    select ((local_day(v_me) + p_days)::timestamp at time zone coalesce(timezone, 'UTC')) into v_ends
    from profiles where id = v_me;
  exception when invalid_parameter_value then
    v_ends := (local_day(v_me) + p_days)::timestamp at time zone 'UTC';
  end;

  insert into pools (
    creator_id, name, description, proof_description, category, frequency, habit,
    stake_amount, duration_days, max_players, is_private, status, starts_at, ends_at
  ) values (
    v_me, v_name, v_habit.about, v_habit.proof, v_habit.category::pool_category,
    v_habit.frequency::pool_frequency, v_habit.key,
    0, p_days, cardinality(v_friends) + 1, true, 'active', now(), v_ends
  ) returning id into v_pool;
  insert into pool_members (pool_id, user_id) values (v_pool, v_me);
  insert into pool_invites (pool_id, invited_by, invited_user_id, status)
    select v_pool, v_me, f, 'pending' from unnest(v_friends) f;
  return v_pool;
end;
$$;

-- An invite is what lets someone into a private pool, so only its maker can write one,
-- and the person invited can answer it but not point it at another pool.
create policy "invites: friends, by the pool's maker" on public.pool_invites
  for insert to authenticated
  with check (
    invited_by = auth.uid() and status = 'pending'
    and public.made_pool(pool_id) and public.are_friends(auth.uid(), invited_user_id)
  );
create policy "invites: answer your own" on public.pool_invites
  for update to authenticated
  using (invited_user_id = auth.uid() and status = 'pending')
  with check (invited_user_id = auth.uid() and status in ('accepted', 'declined'));
revoke update, truncate on public.pool_invites from anon, authenticated;
grant update (status, responded_at) on public.pool_invites to authenticated;

-- Same name and arguments as before, but the player id sent has to be your own.
create or replace function public.accept_pool_invite(p_invite_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pool uuid;
begin
  if p_user_id is distinct from auth.uid() then
    raise exception 'Not your invite' using errcode = '42501';
  end if;
  update pool_invites set status = 'accepted', responded_at = now()
  where id = p_invite_id and invited_user_id = p_user_id and status = 'pending'
  returning pool_id into v_pool;
  if v_pool is null then
    raise exception 'That invite is gone' using errcode = 'P0001', hint = 'pool_closed';
  end if;
  insert into pool_members (pool_id, user_id) values (v_pool, p_user_id)
  on conflict (pool_id, user_id) do nothing;
end;
$$;

-- 6. Friends -----------------------------------------------------------------------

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
  if exists (
    select 1 from friendships
    where (requester_id = new.requester_id and addressee_id = new.addressee_id)
      or (requester_id = new.addressee_id and addressee_id = new.requester_id)
  ) then
    raise exception 'Already asked' using errcode = 'P0001', hint = 'already_asked';
  end if;
  return new;
end;
$$;

drop trigger if exists friendships_check_request on public.friendships;
create trigger friendships_check_request before insert on public.friendships
  for each row execute function public.check_friend_request();

create policy "friends: ask as yourself" on public.friendships
  for insert to authenticated with check (requester_id = auth.uid());
-- Before this, the person asking could also say yes.
create policy "friends: answer when asked" on public.friendships
  for update to authenticated
  using (addressee_id = auth.uid()) with check (addressee_id = auth.uid());
revoke update, truncate on public.friendships from anon, authenticated;
grant update (status) on public.friendships to authenticated;

-- 7. Usernames ---------------------------------------------------------------------

-- "Find by username" needs everyone to have one. Made from the name, with a number on
-- the end when it's taken.
create or replace function public.free_username(p_name text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  v_base text := left(regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]', '', 'g'), 20);
  v_try text;
begin
  if char_length(v_base) < 2 then
    v_base := 'player';
  end if;
  v_try := v_base;
  perform pg_advisory_xact_lock(hashtextextended('username:' || v_base, 0));
  while exists (select 1 from profiles where lower(username) = v_try) loop
    v_try := v_base || (10 + floor(random() * 99990))::int;
  end loop;
  return v_try;
end;
$$;

create or replace function public.give_username()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.username := free_username(new.display_name);
  return new;
end;
$$;

drop trigger if exists profiles_give_username on public.profiles;
create trigger profiles_give_username before insert on public.profiles
  for each row when (new.username is null or new.username = '')
  execute function public.give_username();

do $$
declare
  p record;
begin
  for p in select id, display_name from profiles where username is null or username = '' order by created_at loop
    update profiles set username = free_username(p.display_name) where id = p.id;
  end loop;
end $$;

-- 8. Nudges ------------------------------------------------------------------------

create table if not exists public.nudges (
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  -- The day it is for the person nudged. One nudge per friend per day.
  day date not null,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id, day)
);
alter table public.nudges enable row level security;
-- No policies: it's only reached through the two functions below.
revoke all on public.nudges from anon, authenticated;

create or replace function public.nudge_friend(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(are_friends(auth.uid(), p_user_id), false) then
    raise exception 'You can only nudge friends' using errcode = '42501';
  end if;
  insert into nudges (from_id, to_id, day) values (auth.uid(), p_user_id, local_day(p_user_id))
  on conflict do nothing;
end;
$$;

create or replace function public.nudges_today()
returns table (friend_id uuid, by_me boolean)
language sql stable security definer set search_path = public as $$
  select case when from_id = auth.uid() then to_id else from_id end, from_id = auth.uid()
  from nudges
  where auth.uid() in (from_id, to_id) and day = local_day(to_id)
  order by created_at desc;
$$;

-- 9. Who may call what -------------------------------------------------------------

-- These took the caller's word for whose money moved, and for the size of the pool.
do $$
declare
  f record;
begin
  for f in
    select oid::regprocedure as sig from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('record_sol_transaction', 'increment_pool_players')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

revoke execute on function public.can_see_pool(uuid) from public, anon;
revoke execute on function public.made_pool(uuid) from public, anon;
revoke execute on function public.are_friends(uuid, uuid) from public, anon;
revoke execute on function public.set_share_photos(uuid, boolean) from public, anon;
revoke execute on function public.start_private_pool(text, text, int, uuid[]) from public, anon;
revoke execute on function public.accept_pool_invite(uuid, uuid) from public, anon;
revoke execute on function public.free_username(text) from public, anon, authenticated;
revoke execute on function public.nudge_friend(uuid) from public, anon;
revoke execute on function public.nudges_today() from public, anon;

grant execute on function public.can_see_pool(uuid) to authenticated;
grant execute on function public.made_pool(uuid) to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.set_share_photos(uuid, boolean) to authenticated;
grant execute on function public.start_private_pool(text, text, int, uuid[]) to authenticated;
grant execute on function public.accept_pool_invite(uuid, uuid) to authenticated;
grant execute on function public.nudge_friend(uuid) to authenticated;
grant execute on function public.nudges_today() to authenticated;

commit;
