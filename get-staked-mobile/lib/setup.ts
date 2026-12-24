import type { User } from '@supabase/supabase-js';
import type { Enums, Tables } from './database.types';
import { drawnRank } from './habits';
import { supabase } from './supabase';

export type Coach = Enums<'coach_persona'>;
export type HabitPool = Pick<
  Tables<'pools'>,
  'id' | 'name' | 'category' | 'frequency' | 'current_players' | 'max_players'
>;

const SHOWN = 6;

/** Public pools a new player can start with: the ones with their own drawing first. */
export async function loadStarterHabits(): Promise<HabitPool[]> {
  const { data, error } = await supabase
    .from('pools')
    .select('id, name, category, frequency, current_players, max_players')
    .in('status', ['waiting', 'active'])
    .eq('is_private', false)
    .order('created_at', { ascending: true });
  if (error) throw error;

  return data
    .filter((pool) => (pool.current_players ?? 0) < pool.max_players)
    .sort((a, b) => drawnRank(a.name) - drawnRank(b.name))
    .slice(0, SHOWN);
}

/** True for an account that hasn't picked a habit yet. */
export async function needsSetup(user: User): Promise<boolean> {
  if (user.user_metadata.setup_done) return false;
  const { count, error } = await supabase
    .from('pool_members')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);
  return !error && !count;
}

/** Joins the picked habits and saves the coach. Safe to run again if part of it failed. */
export async function finishSetup(userId: string, habits: string[], coach: Coach) {
  const { data: joined, error: readError } = await supabase
    .from('pool_members')
    .select('pool_id')
    .eq('user_id', userId)
    .in('pool_id', habits);
  if (readError) throw readError;

  const missing = habits.filter((id) => !joined.some((row) => row.pool_id === id));
  if (missing.length) {
    const { error } = await supabase
      .from('pool_members')
      .insert(missing.map((pool_id) => ({ pool_id, user_id: userId, status: 'active' as const })));
    if (error) throw error;
  }

  const { count } = await supabase
    .from('pool_members')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ coach_persona: coach, ...(count != null && { total_pools_joined: count }) })
    .eq('id', userId);
  if (profileError) throw profileError;
  await saveTimezone(userId);

  const { error } = await supabase.auth.updateUser({ data: { setup_done: true } });
  if (error) throw error;
}

/** The database works out "today" and midnight from this. */
export async function saveTimezone(userId: string) {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  if (!timeZone) return;
  const { error } = await supabase.from('profiles').update({ timezone: timeZone }).eq('id', userId);
  if (error) console.warn('Could not save the time zone:', error.message);
}
