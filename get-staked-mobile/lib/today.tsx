import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './auth-context';
import type { Tables } from './database.types';
import { addDays, dayKey } from './days';
import { habitHint } from './habits';
import { openPhotos, type PhotoSource } from './photos';
import { isOver, notStarted } from './pools';
import { planReminders } from './reminders';
import { saveTimezone } from './setup';
import { supabase } from './supabase';

export type HabitStatus = 'todo' | 'approved' | 'waiting' | 'retake';

export interface Habit {
  poolId: string;
  memberId: string;
  name: string;
  category: Tables<'pools'>['category'];
  frequency: Tables<'pools'>['frequency'];
  /** Which drawing it uses, for a private pool. */
  habit?: string | null;
  /** Set on a sponsored pool. */
  first_day?: string | null;
  /** What the photo should show. */
  hint: string;
  status: HabitStatus;
  /** Photos sent today, whatever came of them. */
  sent: number;
  /** Today's approved photo. */
  photo?: PhotoSource;
}

export interface PastPhoto {
  day: string;
  habit: string;
  photo?: PhotoSource;
}

export interface Friend {
  id: string;
  name: string;
  avatar: string | null;
  streak: number;
  posted: boolean;
  /** Their latest approved photo. The pool is null when it's a private one. */
  lastPool: string | null;
  lastAt: string | null;
}

interface TodayData {
  day: string;
  habits: Habit[];
  /** Approved photos on each day that has any. */
  counts: Record<string, number>;
  streak: number;
  /** Every day with an approved photo, ever. */
  proven: number;
  firstDay: string;
  /** The last three days before today, oldest first. */
  past: PastPhoto[];
  /** Days with a photo a person hasn't decided on yet. */
  waitingDays: string[];
  /** Longest streak first. Null when they couldn't be loaded. */
  friends: Friend[] | null;
}

interface TodayContextType {
  data: TodayData | null;
  failed: boolean;
  refresh: () => Promise<void>;
  /** Shows an approved photo at once, without waiting to reload. */
  markApproved: (poolId: string, photo: PhotoSource) => void;
  /** Counts one more photo sent, and what came of it. */
  markStatus: (poolId: string, status: 'waiting' | 'retake') => void;
}

const TodayContext = createContext<TodayContextType | undefined>(undefined);

// More than the calendar shows, so the last lit day before a long gap is in here too.
const DAYS_LOADED = 120;

async function load(userId: string, joinedAt: string): Promise<TodayData> {
  const day = dayKey();
  const [members, lit, streak, proofs, friends] = await Promise.all([
    supabase
      .from('pool_members')
      .select('id, pool_id, pools (*)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('joined_at', { ascending: true }),
    supabase
      .from('daily_habits')
      .select('habit_date, proofs_count', { count: 'exact' })
      .eq('user_id', userId)
      .gt('proofs_count', 0)
      .order('habit_date', { ascending: false })
      .limit(DAYS_LOADED),
    supabase.rpc('calculate_global_streak', { p_user_id: userId }),
    supabase
      .from('proofs')
      .select('pool_id, status, image_url, proof_date, pools (name)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase.rpc('friends_today'),
  ]);
  const problem = members.error ?? lit.error ?? streak.error ?? proofs.error;
  if (problem) throw problem;
  if (friends.error) console.warn('Could not load friends:', friends.error.message);

  const today = proofs.data!.filter((proof) => proof.proof_date === day);
  const past = new Map<string, (typeof today)[number]>();
  for (const proof of proofs.data!) {
    if (
      proof.status === 'approved' &&
      proof.proof_date &&
      proof.proof_date < day &&
      !past.has(proof.proof_date)
    ) {
      past.set(proof.proof_date, proof);
    }
  }
  const lastThree = [...past]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 3)
    .reverse();
  const approvedToday = today.filter((proof) => proof.status === 'approved');
  const photos = await openPhotos(
    [...lastThree.map(([, proof]) => proof), ...approvedToday].map((proof) => proof.image_url),
  );

  const habits: Habit[] = members
    .data!.filter(
      ({ pools: pool }) =>
        pool && (pool.status === 'active' || pool.status === 'waiting') && !isOver(pool) && !notStarted(pool),
    )
    .map((member) => {
      const pool = member.pools!;
      const mine = today.filter((proof) => proof.pool_id === member.pool_id);
      const approved = mine.find((proof) => proof.status === 'approved');
      const latest = mine[0]?.status;
      return {
        poolId: member.pool_id,
        memberId: member.id,
        name: pool.name,
        category: pool.category,
        frequency: pool.frequency,
        habit: pool.habit,
        first_day: pool.first_day,
        hint: habitHint(pool),
        status: approved ? 'approved' : !latest ? 'todo' : latest === 'rejected' ? 'retake' : 'waiting',
        sent: mine.length,
        photo: approved && photos[approved.image_url],
      };
    });

  const counts: Record<string, number> = {};
  for (const row of lit.data!) counts[row.habit_date] = row.proofs_count ?? 0;
  const oldest = lit.data!.at(-1)?.habit_date;
  const joined = dayKey(new Date(joinedAt));

  return {
    day,
    habits,
    counts,
    streak: streak.data?.[0]?.current_streak ?? 0,
    proven: lit.count ?? lit.data!.length,
    firstDay: oldest && oldest < joined ? oldest : joined,
    past: lastThree.map(([proofDay, proof]) => ({
      day: proofDay,
      habit: proof.pools?.name ?? '',
      photo: photos[proof.image_url],
    })),
    waitingDays: proofs
      .data!.filter((proof) => proof.status === 'pending' && proof.proof_date)
      .map((proof) => proof.proof_date!),
    friends:
      friends.data?.map((friend) => ({
        id: friend.user_id,
        name: friend.name || 'Friend',
        avatar: friend.avatar_url,
        streak: friend.streak,
        posted: friend.posted,
        lastPool: friend.last_pool,
        lastAt: friend.last_at,
      })) ?? null,
  };
}

export function TodayProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const userId = user?.id;
  const joinedAt = user?.created_at;
  const [data, setData] = useState<TodayData | null>(null);
  const [failed, setFailed] = useState(false);
  // Only the newest load may write, so a slow one can't undo a square that just turned green.
  const turn = useRef(0);

  const refresh = useCallback(async () => {
    if (!userId || !joinedAt) return;
    const mine = ++turn.current;
    try {
      const next = await load(userId, joinedAt);
      if (mine !== turn.current) return;
      setData(next);
      setFailed(false);
      planReminders(!!next.counts[next.day]).catch(() => {});
    } catch (err) {
      if (mine !== turn.current) return;
      console.warn('Could not load today:', err);
      setFailed(true);
    }
  }, [userId, joinedAt]);

  useEffect(() => {
    setData(null);
    setFailed(false);
    refresh();
    // Coming back to the app can mean a new day, or that a friend has answered.
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const loads = turn;
    return () => {
      loads.current++;
      listener.remove();
    };
  }, [refresh]);

  // The database works out midnight from this, so keep it right when someone travels.
  const savedZone = profile?.timezone;
  useEffect(() => {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (userId && savedZone !== undefined && here && here !== savedZone) saveTimezone(userId);
  }, [userId, savedZone]);

  const markApproved = useCallback((poolId: string, photo: PhotoSource) => {
    turn.current++;
    setData((now) => {
      if (!now || now.habits.find((habit) => habit.poolId === poolId)?.status === 'approved') return now;
      const before = now.counts[now.day] ?? 0;
      return {
        ...now,
        habits: now.habits.map((habit) =>
          habit.poolId === poolId ? { ...habit, status: 'approved', photo } : habit,
        ),
        counts: { ...now.counts, [now.day]: before + 1 },
        streak: before ? now.streak : now.streak + 1,
        proven: before ? now.proven : now.proven + 1,
      };
    });
    planReminders(true).catch(() => {});
  }, []);

  const markStatus = useCallback((poolId: string, status: 'waiting' | 'retake') => {
    turn.current++;
    setData(
      (now) =>
        now && {
          ...now,
          habits: now.habits.map((habit) =>
            habit.poolId === poolId ? { ...habit, status, sent: habit.sent + 1 } : habit,
          ),
        },
    );
  }, []);

  return (
    <TodayContext.Provider value={{ data, failed, refresh, markApproved, markStatus }}>
      {children}
    </TodayContext.Provider>
  );
}

export function useToday() {
  const context = useContext(TodayContext);
  if (!context) throw new Error('useToday must be used within a TodayProvider');
  return context;
}

/** The day a streak ended yesterday, if it did and nobody can still save it. */
export function lapsedYesterday(data: TodayData): boolean {
  const yesterday = addDays(data.day, -1);
  return (
    data.proven > 0 &&
    data.streak === 0 &&
    !data.counts[yesterday] &&
    !data.waitingDays.includes(yesterday) &&
    data.firstDay < yesterday
  );
}
