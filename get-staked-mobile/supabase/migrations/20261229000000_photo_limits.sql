-- Three photos per pool per day.
--
-- Every photo that was sent counts, whatever came of it: turned down, waiting for a
-- person, or replaced by a newer one. The day is the player's own, like everywhere else.
--
-- Deletes no rows. Safe to run more than once. Run after 20261228000000.

begin;

-- Players can't take a photo back to get another go.
do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'proofs' and cmd in ('DELETE', 'ALL')
  loop
    execute format('drop policy %I on public.proofs', p.policyname);
  end loop;
end $$;
revoke delete on public.proofs from anon, authenticated;

create or replace function public.stop_fourth_photo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  -- Two photos sent at the same moment take turns, so they can't both be the third.
  perform 1 from pool_members where id = new.member_id for update;
  if (
    select count(*) from proofs
    where user_id = new.user_id and pool_id = new.pool_id and proof_date = new.proof_date
  ) >= 3 then
    raise exception 'That was three photos today' using errcode = 'P0001', hint = 'three_a_day';
  end if;
  return new;
end;
$$;

-- Triggers run in name order. This one comes after proofs_start_pending, which fills in
-- the day, and proofs_stop_second, so a green day still says it's green.
drop trigger if exists proofs_three_a_day on public.proofs;
create trigger proofs_three_a_day before insert on public.proofs
  for each row execute function public.stop_fourth_photo();

create index if not exists proofs_player_pool_day on public.proofs (user_id, pool_id, proof_date);

revoke execute on function public.stop_fourth_photo() from public, anon, authenticated;

commit;
