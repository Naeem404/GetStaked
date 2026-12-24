-- Your wallet address and time zone are yours.
--
-- Before this, any signed-in player could read them for everybody, and the leaderboard
-- gave out wallet addresses to people who weren't even signed in. A name next to a wallet
-- address shows that person's whole history on Solana.
--
-- Apps from before this ask for every column of a profile, which stops working here. Run it
-- once getstaked.ca serves the new site. Deletes no rows. Safe to run more than once.

begin;

-- A column added to profiles later is private until it's granted here too.
do $$
declare
  v_open text;
begin
  select string_agg(quote_ident(column_name), ', ') into v_open
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles'
    and column_name not in ('wallet_address', 'timezone');
  revoke select on public.profiles from anon, authenticated;
  execute format('grant select (%s) on public.profiles to authenticated', v_open);
end $$;

-- All of your own.
create or replace function public.my_profile()
returns setof public.profiles language sql stable security definer set search_path = public as $$
  select * from profiles where id = auth.uid();
$$;

revoke execute on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;

-- Same shape as before, so nothing that reads it breaks. The wallet is always empty.
create or replace function public.get_global_leaderboard(p_limit int default 50)
returns table (
  user_id uuid, display_name text, username text, avatar_url text, wallet_address text,
  current_streak int, best_streak int, total_pools_joined int, total_pools_won int,
  total_sol_earned numeric, total_proofs_submitted int, rank bigint
) language sql stable security definer set search_path = public as $$
  select p.id, p.display_name::text, p.username::text, p.avatar_url::text, null::text,
    coalesce(p.current_streak, 0)::int, coalesce(p.best_streak, 0)::int,
    coalesce(p.total_pools_joined, 0)::int, coalesce(p.total_pools_won, 0)::int,
    coalesce(p.total_sol_earned, 0)::numeric, coalesce(p.total_proofs_submitted, 0)::int,
    row_number() over (
      order by coalesce(p.current_streak, 0) desc, coalesce(p.best_streak, 0) desc,
        coalesce(p.total_proofs_submitted, 0) desc
    )
  from profiles p
  where coalesce(p.current_streak, 0) > 0 or coalesce(p.total_pools_joined, 0) > 0
  order by 12
  limit least(p_limit, 200);
$$;

commit;
