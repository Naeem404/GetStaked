import type { ReactNode } from 'react';
import { GymArt } from '@/components/drawings/gym';
import { LaptopArt } from '@/components/drawings/laptop';
import { ReadArt } from '@/components/drawings/read';
import { RunArt } from '@/components/drawings/run';
import { RunWatchArt } from '@/components/drawings/run-watch';
import { ShowerArt } from '@/components/drawings/shower';
import { SketchArt } from '@/components/drawings/sketch';
import { WaterArt } from '@/components/drawings/water';
import type { Tables } from './database.types';

// `habit` says which drawing a private pool uses. Public pools are matched by name, except
// a sponsor's: those have a first day, and wording of their own.
type Named = Pick<Tables<'pools'>, 'name'> & { habit?: string | null; first_day?: string | null };
type Pool = Named & Pick<Tables<'pools'>, 'category' | 'frequency'>;

// The habits the design drew, with its short wording. The pool itself comes from the database.
export const DRAWN = [
  {
    key: 'gym',
    name: 'Gym Warrior',
    art: <GymArt />,
    line: 'Five times a week',
    hint: 'You at the gym, or the equipment',
    ask: (who: string) => `Is ${who} at the gym?`,
  },
  {
    key: 'read',
    name: 'Read 30 Pages',
    art: <ReadArt />,
    line: '30 pages every day',
    hint: 'The page you’re on',
    ask: (who: string) => `Is ${who} reading?`,
  },
  {
    key: 'run',
    name: 'Morning Run Club',
    art: <RunArt />,
    line: '2 miles before 9am',
    hint: 'You on your run, or your running app',
    ask: (who: string) => `Is ${who} on a run?`,
  },
  {
    key: 'sketch',
    name: 'Daily Sketch Club',
    art: <SketchArt />,
    line: 'Draw something new',
    hint: 'Today’s sketch, with the date on it',
    ask: (who: string) => `Did ${who} draw something?`,
  },
  {
    key: 'water',
    name: 'Hydration Heroes',
    art: <WaterArt />,
    line: '8 glasses a day',
    hint: 'Your water bottle or glass',
    ask: (who: string) => `Is ${who} drinking water?`,
  },
  {
    key: 'shower',
    name: 'Cold Shower Warriors',
    art: <ShowerArt />,
    line: '2 minutes, every morning',
    hint: 'The shower, not you',
    ask: (who: string) => `Is this ${who}’s shower?`,
  },
];

const BY_CATEGORY: Record<string, ReactNode> = {
  fitness: <GymArt />,
  health: <WaterArt />,
  education: <ReadArt />,
  wellness: <ShowerArt />,
  productivity: <LaptopArt />,
  creative: <SketchArt />,
};
/** The six kinds of challenge a sponsor can set, in the design's order. */
export const CATEGORIES = [
  { key: 'fitness', name: 'Fitness', art: <RunWatchArt /> },
  { key: 'health', name: 'Health', art: <WaterArt /> },
  { key: 'education', name: 'Education', art: <ReadArt /> },
  { key: 'wellness', name: 'Wellness', art: <ShowerArt /> },
  { key: 'productivity', name: 'Productivity', art: <LaptopArt /> },
  { key: 'creative', name: 'Creative', art: <SketchArt /> },
] as const;
export type Category = (typeof CATEGORIES)[number]['key'];
export const categoryArt = (key: string | null) =>
  (CATEGORIES.find((one) => one.key === key) ?? CATEGORIES[0]).art;

const OFTEN = { daily: 'Every day', '5x_week': 'Five times a week', '3x_week': 'Three times a week' };

const drawn = (pool: Named) =>
  pool.first_day
    ? undefined
    : DRAWN.find((habit) => (pool.habit ? habit.key === pool.habit : habit.name === pool.name));

/** Where a pool comes in a list: the ones with their own drawing first. */
export function drawnRank(name: string) {
  const at = DRAWN.findIndex((habit) => habit.name === name);
  return at < 0 ? DRAWN.length : at;
}

export const habitArt = (pool: Pool) =>
  pool.first_day
    ? categoryArt(pool.category)
    : (drawn(pool)?.art ?? BY_CATEGORY[pool.category ?? ''] ?? <GymArt />);
export const habitLine = (pool: Pool) => drawn(pool)?.line ?? OFTEN[pool.frequency ?? 'daily'];

/** What the photo should show, short enough to sit over the camera. */
export const habitHint = (pool: Named & Pick<Tables<'pools'>, 'proof_description'>) =>
  drawn(pool)?.hint ?? pool.proof_description;

/** What to ask a friend about a photo the AI wasn't sure of. */
export const habitQuestion = (poolName: string | null, who: string) =>
  drawn({ name: poolName ?? '' })?.ask(who) ?? `Does ${who}’s photo count?`;
