-- Honest profiles, and deleting your own account.
--
-- Running this file deletes no rows. It adds delete_account, which removes one player's
-- data when that player asks for it in Settings. Only the delete-account function can
-- call it. Safe to run more than once. Run after 20261226000000.

begin;

-- 1. Players can edit their name, picture, coach and wallet, but not their results ---

-- Not "security definer", so current_user is whoever really made the change: the player,
-- or the owner of a function like calculate_global_streak.
create or replace function public.keep_profile_honest()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.current_streak := 0;
    new.best_streak := 0;
    new.total_proofs_submitted := 0;
    new.total_proofs_verified := 0;
    new.total_pools_won := 0;
    new.total_sol_earned := 0;
    new.total_sol_staked := 0;
  else
    new.current_streak := old.current_streak;
    new.best_streak := old.best_streak;
    new.total_proofs_submitted := old.total_proofs_submitted;
    new.total_proofs_verified := old.total_proofs_verified;
    new.total_pools_won := old.total_pools_won;
    new.total_sol_earned := old.total_sol_earned;
    new.total_sol_staked := old.total_sol_staked;
  end if;

  if tg_op = 'UPDATE' and new.username is distinct from old.username then
    new.username := lower(btrim(coalesce(new.username, '')));
    if new.username !~ '^[a-z0-9_]{2,30}$' then
      raise exception 'Use 2 to 30 letters, numbers or underscores' using errcode = 'P0001', hint = 'bad_username';
    end if;
  end if;
  return new;
end;
$$;

-- Runs before profiles_give_username, which fills in a missing one.
drop trigger if exists profiles_a_keep_honest on public.profiles;
create trigger profiles_a_keep_honest before insert or update on public.profiles
  for each row execute function public.keep_profile_honest();

-- 2. Deleting an account -----------------------------------------------------------

-- All of it happens, or none of it. The photos themselves are removed by the
-- delete-account function, because files can't be deleted from here.
create or replace function public.delete_account(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pool record;
  v_next uuid;
begin
  if p_user_id is null then
    raise exception 'Whose account?';
  end if;
  if exists (
    select 1 from pools where sponsor_id = p_user_id and status in ('waiting', 'active', 'settling')
  ) then
    raise exception 'A pool you sponsor is still running' using errcode = 'P0001', hint = 'still_sponsoring';
  end if;

  delete from proof_reviews where user_id = p_user_id;
  -- Photos they were asked about go back to whoever else can answer.
  update proof_reviews set reviewer_id = null where reviewer_id = p_user_id;
  delete from proofs where user_id = p_user_id;
  delete from pool_members where user_id = p_user_id;
  delete from transactions where user_id = p_user_id;
  delete from activity_log where user_id = p_user_id;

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

revoke execute on function public.delete_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_account(uuid) to service_role;

commit;
