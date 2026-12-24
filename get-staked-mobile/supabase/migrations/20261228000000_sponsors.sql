-- Sponsored challenges: a sponsor puts up a fixed prize for every spot, and everyone who
-- finishes gets one.
--
-- The money sits in a vault on Solana's test network (devnet), one address per challenge.
-- Nothing here can move it. These tables say what should be paid, and the vault function
-- does the paying.
--
-- Running this file deletes no rows. Safe to run more than once. Run after 20261227000000.

begin;

-- 1. Tables ------------------------------------------------------------------------

-- A challenge starts here. It becomes a pool, with the same id, once the money arrives.
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null,
  name text not null check (char_length(name) between 1 and 28),
  category pool_category not null,
  rule text not null check (char_length(rule) between 6 and 120),
  days int not null check (days in (7, 14, 21, 30)),
  join_days int not null check (join_days in (3, 7, 14)),
  ask_photos boolean not null default true,
  prize numeric not null,
  coin text not null check (coin in ('SOL', 'USDC')),
  -- The most winners there can be, and so also how many can join.
  spots int not null check (spots between 1 and 200),
  vault_address text,
  status text not null default 'unfunded' check (status in ('unfunded', 'funded', 'cancelled')),
  created_at timestamptz not null default now(),
  funded_at timestamptz,
  constraint challenges_prize_check check (
    prize = round(prize, 4) and prize <= 1000000
    -- Solana refuses to open a new wallet with less than about 0.0009 SOL.
    and prize >= case coin when 'SOL' then 0.001 else 0.01 end
  )
);
create index if not exists challenges_sponsor on public.challenges (sponsor_id);
alter table public.challenges enable row level security;
revoke all on public.challenges from anon, authenticated;

-- Everything that has left a vault, or is about to. Rows are kept for good.
create table if not exists public.vault_payments (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  kind text not null check (kind in ('prize', 'back')),
  -- Empty once that person has deleted their account.
  user_id uuid,
  amount numeric not null check (amount > 0),
  coin text not null check (coin in ('SOL', 'USDC')),
  status text not null default 'due' check (status in ('due', 'sending', 'sent')),
  -- Saved before anything is sent, so a payment is never made twice.
  to_address text,
  signature text,
  signed_tx text,
  last_valid_height bigint,
  busy_until timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create unique index if not exists vault_payments_one_prize
  on public.vault_payments (challenge_id, user_id) where kind = 'prize';
create unique index if not exists vault_payments_one_back
  on public.vault_payments (challenge_id) where kind = 'back' and status <> 'sent';
alter table public.vault_payments enable row level security;
revoke all on public.vault_payments from anon, authenticated;

alter table public.pools add column if not exists prize numeric;
alter table public.pools add column if not exists prize_coin text;
-- Only sponsored challenges have these two. Everyone in one starts on the same day.
alter table public.pools add column if not exists joins_close_at timestamptz;
alter table public.pools add column if not exists first_day date;
-- Whether the sponsor asked to use photos at all.
alter table public.pools add column if not exists ask_photos boolean not null default true;

-- 2. When things happen ------------------------------------------------------------

-- The last day is over once it's over everywhere, which is noon UTC the next day.
create or replace function public.day_is_over(p_day date)
returns boolean language sql stable set search_path = public as $$
  select now() >= (p_day + 1)::timestamp at time zone 'UTC' + interval '12 hours';
$$;

-- What players can set on a pool. The new columns are the sponsor's, so players can't.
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
  new.prize := null;
  new.prize_coin := null;
  new.joins_close_at := null;
  new.first_day := null;
  new.is_hot := false;
  new.settled_at := null;
  new.max_players := least(greatest(new.max_players, 2), 50);
  if new.status not in ('waiting', 'active') then
    new.status := 'waiting';
  end if;
  return new;
end;
$$;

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
      or (v_pool.is_private and v_pool.ends_at < now())
      or v_pool.joins_close_at <= now() then
      raise exception 'That pool is closed' using errcode = 'P0001', hint = 'pool_closed';
    end if;
    if v_pool.is_private and not can_see_pool(v_pool.id) then
      raise exception 'You need an invite to join' using errcode = '42501';
    end if;
  end if;
  if v_pool.first_day is not null and v_pool.sponsor_id = new.user_id then
    raise exception 'You''re the sponsor' using errcode = 'P0001', hint = 'own_pool';
  end if;

  -- In a sponsored pool everyone who joined keeps their spot, even after missing a day.
  select count(*) into v_players from pool_members
  where pool_id = new.pool_id
    and (status in ('active', 'completed') or v_pool.first_day is not null);
  if v_players >= v_pool.max_players then
    raise exception 'That pool is full' using errcode = 'P0001', hint = 'pool_full';
  end if;
  return new;
end;
$$;

create or replace function public.count_pool_players()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pool uuid := case when tg_op = 'DELETE' then old.pool_id else new.pool_id end;
  v_fixed boolean;
  v_players int;
begin
  -- A sponsored pool has its own dates, and keeps counting people who missed a day.
  select first_day is not null into v_fixed from pools where id = v_pool;
  select count(*) into v_players from pool_members
  where pool_id = v_pool and (v_fixed or status in ('active', 'completed'));

  if v_fixed then
    update pools set current_players = v_players, updated_at = now() where id = v_pool;
    return null;
  end if;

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

-- Photos only count between the first day and the last. The name puts it after
-- proofs_start_pending, which fills in the day.
create or replace function public.keep_photo_in_challenge()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pool record;
begin
  if auth.uid() is null then
    return new;
  end if;
  select first_day, duration_days into v_pool from pools where id = new.pool_id;
  if new.proof_date < v_pool.first_day then
    raise exception 'It hasn''t started' using errcode = 'P0001', hint = 'not_started';
  elsif new.proof_date >= v_pool.first_day + v_pool.duration_days then
    raise exception 'It has ended' using errcode = 'P0001', hint = 'pool_closed';
  end if;
  return new;
end;
$$;

drop trigger if exists proofs_stay_in_challenge on public.proofs;
create trigger proofs_stay_in_challenge before insert on public.proofs
  for each row execute function public.keep_photo_in_challenge();

-- 3. Making a challenge ------------------------------------------------------------

create or replace function public.start_challenge(
  p_user_id uuid, p_name text, p_category text, p_rule text, p_days int, p_join_days int,
  p_ask_photos boolean, p_prize numeric, p_coin text, p_spots int
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if (select count(*) from challenges where sponsor_id = p_user_id and status = 'unfunded') >= 20 then
    raise exception 'Fund or cancel one of your others first' using errcode = 'P0001', hint = 'too_many';
  end if;
  insert into challenges (sponsor_id, name, category, rule, days, join_days, ask_photos, prize, coin, spots)
  values (
    p_user_id, btrim(regexp_replace(p_name, '\s+', ' ', 'g')), p_category::pool_category,
    btrim(regexp_replace(p_rule, '\s+', ' ', 'g')), p_days, p_join_days,
    coalesce(p_ask_photos, false), p_prize, p_coin, p_spots
  ) returning id into v_id;
  return v_id;
end;
$$;

-- Called once the vault really holds the money. Calling it again changes nothing.
create or replace function public.open_challenge(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  c challenges%rowtype;
  v_first date;
begin
  update challenges set status = 'funded', funded_at = now()
  where id = p_id and status = 'unfunded' returning * into c;
  if not found then
    return exists (select 1 from challenges where id = p_id and status = 'funded');
  end if;

  v_first := (now() at time zone 'UTC')::date + c.join_days;
  insert into pools (
    id, creator_id, sponsor_id, name, description, proof_description, category, frequency,
    stake_amount, duration_days, max_players, is_private, status,
    prize, prize_coin, ask_photos, joins_close_at, first_day, starts_at, ends_at, escrow_address
  ) values (
    c.id, c.sponsor_id, c.sponsor_id, c.name, c.rule, c.rule, c.category, 'daily',
    0, c.days, c.spots, false, 'active',
    c.prize, c.coin, c.ask_photos,
    v_first::timestamp at time zone 'UTC', v_first,
    v_first::timestamp at time zone 'UTC', (v_first + c.days)::timestamp at time zone 'UTC',
    c.vault_address
  );
  return true;
end;
$$;

-- 4. Who won, and what is owed -----------------------------------------------------

-- One line per player: days proven, and days with a photo still waiting for an answer.
create or replace function public.challenge_scores(p_pool_id uuid)
returns table (member_id uuid, user_id uuid, status member_status, done int, waiting int, missed int)
language sql stable security definer set search_path = public as $$
  select m.id, m.user_id, m.status,
    count(*) filter (where d.approved)::int,
    count(*) filter (where d.pending and not d.approved)::int,
    count(*) filter (where not d.approved and not d.pending and day_is_over(d.day))::int
  from pools p
  join pool_members m on m.pool_id = p.id
  cross join lateral (
    select g.day,
      exists (select 1 from proofs f where f.member_id = m.id and f.proof_date = g.day and f.status = 'approved') as approved,
      exists (select 1 from proofs f where f.member_id = m.id and f.proof_date = g.day and f.status in ('pending', 'flagged')) as pending
    from (select p.first_day + n as day from generate_series(0, p.duration_days - 1) n) g
  ) d
  where p.id = p_pool_id and p.first_day is not null
  group by m.id, m.user_id, m.status;
$$;

-- Everyone with a photo for every day wins. Someone whose photo is still waiting for an
-- answer is neither in nor out, and their prize stays in the vault until there is one.
create or replace function public.settle_challenge(p_pool_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  p pools%rowtype;
  s record;
  v_undecided int := 0;
begin
  select * into p from pools where id = p_pool_id for update;
  if not found or p.first_day is null or p.status not in ('active', 'settling')
    or not day_is_over(p.first_day + p.duration_days - 1) then
    return;
  end if;

  for s in select * from challenge_scores(p.id) where status = 'active' loop
    if s.done = p.duration_days then
      update pool_members set status = 'completed', completed_at = now(), winnings = p.prize
      where id = s.member_id;
      insert into vault_payments (challenge_id, kind, user_id, amount, coin)
      values (p.id, 'prize', s.user_id, p.prize, p.prize_coin)
      on conflict do nothing;
      update profiles set total_pools_won = coalesce(total_pools_won, 0) + 1 where id = s.user_id;
    elsif s.missed = 0 then
      v_undecided := v_undecided + 1;
    else
      update pool_members set status = 'failed', failed_at = now() where id = s.member_id;
    end if;
  end loop;

  update pools set
    status = case when v_undecided = 0 then 'completed' else 'settling' end::pool_status,
    settled_at = case when v_undecided = 0 then now() end
  where id = p.id;
end;
$$;

create or replace function public.settle_challenges()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  for v_id in
    select id from pools
    where first_day is not null and status in ('active', 'settling')
      and day_is_over(first_day + duration_days - 1)
    order by first_day limit 50
  loop
    perform settle_challenge(v_id);
  end loop;
end;
$$;

-- What a sponsor can have back now. Empty spots once joining has closed, and prizes
-- nobody won once it has ended. Never a prize somebody can still win, or has won.
create or replace function public.challenge_back(p_pool_id uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select case
    when p.joins_close_at > now() then 0
    else greatest(0,
      p.prize * p.max_players
      - coalesce((select sum(amount) from vault_payments where challenge_id = p.id), 0)
      - p.prize * (
        select count(*) from pool_members m
        where m.pool_id = p.id and m.status in ('active', 'failed', 'withdrawn')
          -- Before it's settled, everyone who joined might still win.
          and (p.status = 'active' or m.status = 'active')
      ))
    end
  from pools p where p.id = p_pool_id and p.first_day is not null;
$$;

create or replace function public.take_back(p_user_id uuid, p_pool_id uuid)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  p pools%rowtype;
  v_amount numeric;
begin
  -- The same lock joining and settling take, so none of them can overlap.
  select * into p from pools where id = p_pool_id for update;
  if not found or p.first_day is null or p.sponsor_id is distinct from p_user_id then
    raise exception 'Not your challenge' using errcode = '42501';
  end if;
  if coalesce((select wallet_address from profiles where id = p_user_id), '') = '' then
    raise exception 'Connect a wallet first' using errcode = 'P0001', hint = 'no_wallet';
  end if;
  select sum(amount) into v_amount from vault_payments
  where challenge_id = p_pool_id and kind = 'back' and status <> 'sent';
  if v_amount is not null then
    return v_amount; -- Already on its way.
  end if;
  v_amount := challenge_back(p_pool_id);
  if v_amount > 0 then
    insert into vault_payments (challenge_id, kind, user_id, amount, coin)
    values (p_pool_id, 'back', p_user_id, v_amount, p.prize_coin);
  end if;
  return v_amount;
end;
$$;

-- Stops a challenge that was never funded. p_held is whatever did reach its vault.
create or replace function public.cancel_challenge(p_user_id uuid, p_id uuid, p_held numeric)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  c challenges%rowtype;
begin
  select * into c from challenges where id = p_id for update;
  if not found or c.sponsor_id <> p_user_id then
    raise exception 'Not your challenge' using errcode = '42501';
  end if;
  if c.status <> 'unfunded' then
    return c.status = 'cancelled';
  end if;
  if p_held > 0 then
    if coalesce((select wallet_address from profiles where id = p_user_id), '') = '' then
      raise exception 'Connect a wallet first' using errcode = 'P0001', hint = 'no_wallet';
    end if;
    insert into vault_payments (challenge_id, kind, user_id, amount, coin)
    values (c.id, 'back', p_user_id, p_held, c.coin);
  end if;
  update challenges set status = 'cancelled' where id = c.id;
  return true;
end;
$$;

-- 5. Paying, one careful step at a time --------------------------------------------

-- Hands out payments to make, and keeps other callers off them for two minutes. A winner
-- with no wallet yet simply waits.
create or replace function public.claim_payments(p_limit int default 5)
returns table (
  id uuid, challenge_id uuid, amount numeric, coin text, status text,
  to_address text, signature text, signed_tx text, last_valid_height bigint
) language sql volatile security definer set search_path = public as $$
  with next as (
    select v.id,
      case when v.status = 'sending' then v.to_address else p.wallet_address end as address
    from vault_payments v
    left join profiles p on p.id = v.user_id
    where (v.busy_until is null or v.busy_until < now())
      and (v.status = 'sending' or (v.status = 'due' and coalesce(p.wallet_address, '') <> ''))
    order by v.busy_until nulls first, v.created_at
    limit least(greatest(p_limit, 1), 20)
    for update of v skip locked
  )
  update vault_payments v set busy_until = now() + interval '2 minutes'
  from next where v.id = next.id
  returning v.id, v.challenge_id, v.amount, v.coin, v.status,
    next.address, v.signature, v.signed_tx, v.last_valid_height;
$$;

create or replace function public.payment_signed(
  p_id uuid, p_to text, p_signature text, p_tx text, p_height bigint
) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update vault_payments set
    status = 'sending', to_address = p_to, signature = p_signature, signed_tx = p_tx, last_valid_height = p_height
  where id = p_id and status = 'due';
  return found;
end;
$$;

-- Only for a transaction that can never land any more.
create or replace function public.payment_expired(p_id uuid, p_signature text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update vault_payments set
    status = 'due', to_address = null, signature = null, signed_tx = null, last_valid_height = null
  where id = p_id and status = 'sending' and signature = p_signature;
  return found;
end;
$$;

create or replace function public.payment_sent(p_id uuid, p_signature text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v vault_payments%rowtype;
begin
  update vault_payments set status = 'sent', sent_at = now(), signed_tx = null, busy_until = null
  where id = p_id and status = 'sending' and signature = p_signature returning * into v;
  if not found or v.kind <> 'prize' then
    return;
  end if;
  update pool_members set payout_tx_signature = v.signature
  where pool_id = v.challenge_id and user_id = v.user_id;
  if v.coin = 'SOL' then
    update profiles set total_sol_earned = coalesce(total_sol_earned, 0) + v.amount where id = v.user_id;
  end if;
end;
$$;

-- 6. What a sponsor sees -----------------------------------------------------------

create or replace function public.my_challenges()
returns table (
  id uuid, name text, category pool_category, rule text, days int, spots int, prize numeric, coin text,
  kind text, vault_address text, first_day date, joins_close_at timestamptz, today int,
  joined int, still int, waiting int, by_day int[], shared int,
  paid numeric, unpaid int, returned numeric, returning_now numeric, back numeric, created_at timestamptz
) language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.category, c.rule, c.days, c.spots, c.prize, c.coin,
    case
      when c.status = 'unfunded' then 'unfunded'
      when p.joins_close_at > now() then 'open'
      when p.status in ('settling', 'completed') then 'done'
      else 'live'
    end,
    c.vault_address, p.first_day, p.joins_close_at,
    least(greatest(local_day(auth.uid()) - p.first_day + 1, 0), c.days),
    coalesce(s.joined, 0), coalesce(s.still, 0), coalesce(s.waiting, 0),
    case when p.first_day is null then '{}'::int[] else array(
      select (
        select count(distinct f.member_id)::int from proofs f
        join pool_members m on m.id = f.member_id
        where f.pool_id = p.id and f.status = 'approved' and f.proof_date = p.first_day + n
      )
      from generate_series(0, c.days - 1) n
      where p.first_day + n <= local_day(auth.uid())
      order by n
    ) end,
    case when p.ask_photos then (
      select count(*)::int from pool_members m
      where m.pool_id = p.id and m.share_photos
        and exists (select 1 from proofs f where f.member_id = m.id and f.status = 'approved')
    ) else 0 end,
    coalesce(v.paid, 0), coalesce(v.unpaid, 0)::int, coalesce(v.returned, 0), coalesce(v.returning_now, 0),
    coalesce(challenge_back(p.id), 0), c.created_at
  from challenges c
  left join pools p on p.id = c.id
  left join lateral (
    select count(*)::int as joined,
      -- "Still in" means no day missed so far. Once it has ended, it means they won.
      count(*) filter (where x.status = 'completed' or (x.status = 'active' and x.missed = 0))::int as still,
      count(*) filter (where x.status = 'active' and x.missed = 0 and x.waiting > 0)::int as waiting
    from challenge_scores(p.id) x
  ) s on true
  left join lateral (
    select sum(amount) filter (where y.kind = 'prize' and y.status = 'sent') as paid,
      count(*) filter (where y.kind = 'prize' and y.status <> 'sent') as unpaid,
      sum(amount) filter (where y.kind = 'back' and y.status = 'sent') as returned,
      sum(amount) filter (where y.kind = 'back' and y.status <> 'sent') as returning_now
    from vault_payments y where y.challenge_id = c.id
  ) v on true
  where c.sponsor_id = auth.uid() and c.status <> 'cancelled'
  order by c.created_at desc;
$$;

-- Photos for a sponsor: approved ones, from players who said yes, in the sponsor's own
-- challenge, and only if the sponsor asked.
create or replace function public.challenge_photos(p_pool_id uuid)
returns table (proof_id uuid, name text, day int, image_url text)
language sql stable security definer set search_path = public as $$
  select f.id, pr.display_name::text, (f.proof_date - p.first_day + 1)::int, f.image_url::text
  from pools p
  join pool_members m on m.pool_id = p.id and m.share_photos
  join proofs f on f.member_id = m.id and f.status = 'approved'
  join profiles pr on pr.id = f.user_id
  where p.id = p_pool_id and p.sponsor_id = auth.uid() and p.first_day is not null and p.ask_photos
  order by f.proof_date desc, pr.display_name
  limit 400;
$$;

-- The same rule, for the picture files themselves.
create or replace function public.can_open_photo(p_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select split_part(p_path, '/', 1) = auth.uid()::text
    or exists (
      select 1 from proof_reviews r
      join proofs f on f.id = r.proof_id
      where r.status = 'pending' and f.user_id::text = split_part(p_path, '/', 1)
        and (f.image_url = p_path or split_part(f.image_url, '/proof-images/', 2) = p_path)
        and can_decide_review(r.id)
    )
    or exists (
      select 1 from proofs f
      join pool_members m on m.id = f.member_id and m.share_photos
      join pools p on p.id = f.pool_id
      where f.user_id::text = split_part(p_path, '/', 1) and f.status = 'approved'
        and (f.image_url = p_path or split_part(f.image_url, '/proof-images/', 2) = p_path)
        and p.sponsor_id = auth.uid() and p.first_day is not null and p.ask_photos
    );
$$;

-- 7. Sponsors never judge photos ----------------------------------------------------

-- A sponsor gets back every prize nobody wins, so they can't be the one to decide.
create or replace function public.queue_proof_review(
  p_proof_id uuid, p_confidence float default null, p_reasoning text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_proof proofs%rowtype;
  v_sponsor uuid;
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

  select sponsor_id into v_sponsor from pools where id = v_proof.pool_id;

  select user_id into v_reviewer from pool_members
  where pool_id = v_proof.pool_id and status = 'active' and user_id <> v_proof.user_id
    and user_id is distinct from v_sponsor
  order by random() limit 1;

  if v_reviewer is null then
    select friend into v_reviewer from (
      select case when requester_id = v_proof.user_id then addressee_id else requester_id end as friend
      from friendships
      where status::text = 'accepted' and v_proof.user_id in (requester_id, addressee_id)
    ) f
    where friend is distinct from v_sponsor
    order by random() limit 1;
  end if;

  insert into proof_reviews (proof_id, pool_id, user_id, reviewer_id, status, ai_confidence, ai_reasoning)
  values (p_proof_id, v_proof.pool_id, v_proof.user_id, v_reviewer, 'pending', p_confidence, p_reasoning)
  returning id into v_review;
  return v_review;
end;
$$;

create or replace function public.can_decide_review(p_review_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from proof_reviews r
    where r.id = p_review_id and r.status = 'pending' and r.user_id <> auth.uid()
      and not exists (select 1 from pools p where p.id = r.pool_id and p.sponsor_id = auth.uid())
      and (
        r.reviewer_id = auth.uid()
        or (
          (r.reviewer_id is null or r.created_at < now() - interval '12 hours')
          and (
            -- People who have finished or dropped out can still help with the last photos.
            exists (select 1 from pool_members m where m.pool_id = r.pool_id and m.user_id = auth.uid())
            or exists (select 1 from friendships f
              where f.status::text = 'accepted'
                and ((f.requester_id = auth.uid() and f.addressee_id = r.user_id)
                  or (f.addressee_id = auth.uid() and f.requester_id = r.user_id)))
          )
        )
      )
  );
$$;

-- 8. Deleting an account -----------------------------------------------------------

-- True while a sponsor has money in a vault, so nobody deletes their way out of paying,
-- or loses what they could have taken back.
create or replace function public.is_sponsoring(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
      select 1 from pools p
      where p.sponsor_id = p_user_id and (
        p.status in ('waiting', 'active', 'settling')
        or (p.first_day is not null and p.prize * p.max_players > coalesce((
          select sum(amount) from vault_payments v where v.challenge_id = p.id and v.status = 'sent'
        ), 0))
      )
    )
    or exists (
      select 1 from vault_payments v where v.user_id = p_user_id and v.kind = 'back' and v.status <> 'sent'
    );
$$;

create or replace function public.delete_account(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pool record;
  v_next uuid;
begin
  if p_user_id is null then
    raise exception 'Whose account?';
  end if;
  if is_sponsoring(p_user_id) then
    raise exception 'A pool you sponsor is still running' using errcode = 'P0001', hint = 'still_sponsoring';
  end if;

  delete from proof_reviews where user_id = p_user_id;
  -- Photos they were asked about go back to whoever else can answer.
  update proof_reviews set reviewer_id = null where reviewer_id = p_user_id;
  delete from proofs where user_id = p_user_id;
  delete from pool_members where user_id = p_user_id;
  delete from transactions where user_id = p_user_id;
  delete from activity_log where user_id = p_user_id;
  -- A prize they never collected goes back to the sponsor. Payments already made stay
  -- in the books, with no name on them.
  delete from vault_payments where user_id = p_user_id and status = 'due';
  update vault_payments set user_id = null where user_id = p_user_id;
  delete from challenges where sponsor_id = p_user_id;

  -- A pool with other people in it carries on without its maker.
  for v_pool in select id from pools where creator_id = p_user_id loop
    select user_id into v_next from pool_members
    where pool_id = v_pool.id order by joined_at limit 1;
    if v_next is null then
      delete from pool_invites where pool_id = v_pool.id;
      delete from pools where id = v_pool.id;
    else
      update pools set creator_id = v_next where id = v_pool.id;
      update pool_invites set invited_by = v_next
      where pool_id = v_pool.id and invited_by = p_user_id and invited_user_id <> v_next;
    end if;
  end loop;

  delete from pool_invites where p_user_id in (invited_by, invited_user_id);
  delete from friendships where p_user_id in (requester_id, addressee_id);
  delete from nudges where p_user_id in (from_id, to_id);
  delete from daily_habits where user_id = p_user_id;
  delete from coach_messages where user_id = p_user_id;
  delete from profiles where id = p_user_id;
  delete from auth.users where id = p_user_id;
end;
$$;

-- 9. Who may call what -------------------------------------------------------------

do $$
declare
  f record;
begin
  -- Anything about money is for the vault function alone.
  for f in
    select oid::regprocedure as sig from pg_proc
    where pronamespace = 'public'::regnamespace and proname in (
      'start_challenge', 'open_challenge', 'challenge_scores', 'settle_challenge', 'settle_challenges',
      'challenge_back', 'take_back', 'cancel_challenge', 'claim_payments', 'payment_signed',
      'payment_expired', 'payment_sent', 'is_sponsoring', 'delete_account', 'queue_proof_review'
    )
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;
grant select, insert, update on public.challenges, public.vault_payments to service_role;

revoke execute on function public.my_challenges() from public, anon;
revoke execute on function public.challenge_photos(uuid) from public, anon;
grant execute on function public.my_challenges() to authenticated;
grant execute on function public.challenge_photos(uuid) to authenticated;

commit;
