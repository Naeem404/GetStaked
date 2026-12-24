import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Category } from '@/lib/habits';
import { bareRule } from '@/lib/sponsor';
import type { Draft } from '@/lib/vault';

/** The form as typed, so a half-finished number is never tidied away. */
interface Typed {
  name: string;
  category: Category;
  days: number;
  rule: string;
  askPhotos: boolean;
  prize: string;
  coin: 'SOL' | 'USDC';
  spots: string;
  joinDays: number;
}

const START: Typed = {
  name: '',
  category: 'fitness',
  days: 14,
  rule: '',
  askPhotos: true,
  prize: '0.5',
  coin: 'SOL',
  spots: '50',
  joinDays: 7,
};

const DraftContext = createContext<{ typed: Typed; set: (more: Partial<Typed>) => void } | null>(null);

/** Everything typed in the four steps feeds the same draft. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const [typed, setTyped] = useState(START);
  const set = (more: Partial<Typed>) => setTyped((now) => ({ ...now, ...more }));
  return <DraftContext.Provider value={{ typed, set }}>{children}</DraftContext.Provider>;
}

export function useDraft() {
  const context = useContext(DraftContext);
  if (!context) throw new Error('useDraft must be used within a DraftProvider');
  return context;
}

/** Reads "0,5" the same as "0.5". Anything that isn't a plain number is 0. */
export const prizeOf = (typed: Typed) => {
  const text = typed.prize.trim().replace(',', '.');
  return /^\d*\.?\d+$|^\d+\.$/.test(text) ? Number(text) : 0;
};
export const spotsOf = (typed: Typed) => (/^\d+$/.test(typed.spots.trim()) ? Number(typed.spots) : 0);

// The database holds a challenge to the same rules.
export const nameProblem = (typed: Typed) => (typed.name.trim() ? '' : 'Give your challenge a name.');
export const ruleProblem = (typed: Typed) =>
  bareRule(typed.rule).length > 5 ? '' : 'Say what the photo must show.';
export const spotsProblem = (typed: Typed) => {
  const spots = spotsOf(typed);
  return spots >= 1 && spots <= 200 ? '' : 'Choose between 1 and 200 winners.';
};
export const prizeProblem = (typed: Typed) => {
  const prize = prizeOf(typed);
  if (prize <= 0) return 'Enter a prize above 0.';
  if (typed.coin === 'SOL' && prize < 0.001) return 'The smallest prize is 0.001 SOL.';
  if (typed.coin === 'USDC' && prize < 0.01) return 'The smallest prize is 0.01 USDC.';
  if (Math.abs(prize * 10_000 - Math.round(prize * 10_000)) > 1e-6) return 'Use up to 4 decimal places.';
  return prize > 1_000_000 ? 'That’s too much for one prize.' : '';
};

export const toDraft = (typed: Typed): Draft => ({
  name: typed.name.trim(),
  category: typed.category,
  rule: typed.rule.trim(),
  days: typed.days,
  join_days: typed.joinDays,
  ask_photos: typed.askPhotos,
  prize: prizeOf(typed),
  coin: typed.coin,
  spots: spotsOf(typed),
});
