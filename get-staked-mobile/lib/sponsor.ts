import type { Database } from './database.types';
import { addDays, dayKey, daysBetween } from './days';
import { openPhotos, type PhotoSource } from './photos';
import { supabase } from './supabase';
import { runVault } from './vault';
import { money } from './wallet';

type Row = Database['public']['Functions']['my_challenges']['Returns'][number];
export type Challenge = Omit<Row, 'kind'> & { kind: 'unfunded' | 'open' | 'live' | 'done' };

const AMOUNTS = ['prize', 'paid', 'returned', 'returning_now', 'back'] as const;

async function read(): Promise<Challenge[]> {
  const { data, error } = await supabase.rpc('my_challenges');
  if (error) throw error;
  return data.map((row) => {
    const challenge = { ...row } as Challenge;
    for (const key of AMOUNTS) challenge[key] = Number(row[key]);
    return challenge;
  });
}

const ended = (c: Challenge) => c.kind === 'live' && !!c.first_day && dayKey() > addDays(c.first_day, c.days);

/** Your challenges, newest first, once the vault has caught up with any that need it. */
export async function loadChallenges(): Promise<Challenge[]> {
  const all = await read();
  if (!all.some((c) => ended(c) || c.unpaid > 0 || c.returning_now > 0 || c.waiting > 0)) return all;
  try {
    await runVault();
  } catch (err) {
    console.warn('The vault will try again later:', err);
    return all;
  }
  return read();
}

export const loadChallenge = async (id: string) =>
  (await loadChallenges()).find((challenge) => challenge.id === id) ?? null;

export interface SharedPhoto {
  id: string;
  name: string;
  day: number;
  photo?: PhotoSource;
}

/** Only from players who said yes. The database leaves out everyone else's. */
export async function loadSharedPhotos(id: string): Promise<SharedPhoto[]> {
  const { data, error } = await supabase.rpc('challenge_photos', { p_pool_id: id });
  if (error) throw error;
  const photos = await openPhotos(data.map((one) => one.image_url));
  return data.map((one) => ({
    id: one.proof_id,
    name: one.name || 'Player',
    day: one.day,
    photo: photos[one.image_url],
  }));
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const daysLeft = (when: string) =>
  Math.max(1, Math.ceil((new Date(when).getTime() - Date.now()) / 86_400_000));

export const total = (c: Challenge) => c.prize * c.spots;
/** What its vault still holds. */
export const held = (c: Challenge) => (c.kind === 'unfunded' ? 0 : total(c) - c.paid - c.returned);

export function stateOf(c: Challenge): string {
  if (c.kind === 'unfunded') return 'Not funded yet';
  if (c.kind === 'open') return `Open to join, ${count(daysLeft(c.joins_close_at!), 'day')} left`;
  if (c.kind === 'done') return 'Finished';
  return c.today ? `Day ${c.today} of ${c.days}` : 'Starts tomorrow';
}

export function rateOf(c: Challenge) {
  const open = c.kind === 'open';
  const of = open ? c.spots : c.joined;
  const part = open ? c.joined : c.still;
  return {
    percent: `${of ? Math.round((part / of) * 100) : 0}%`,
    word: open ? 'full' : c.kind === 'done' ? 'finished' : 'still in',
    of: open ? `${part} of ${count(of, 'spot')}` : `${part} of ${count(of, 'player')}`,
  };
}

/** The amber box: why there is money to take back, and what stays put. */
export function takeBackWords(c: Challenge) {
  if (c.returning_now > 0) {
    return { why: `${money(c.returning_now, c.coin)} is on its way to your wallet.`, keep: '', take: false };
  }
  if (c.back <= 0) {
    if (c.returned <= 0) return null;
    return { why: `${money(c.returned, c.coin)} is back in your wallet.`, keep: winnersPaid(c), take: false };
  }
  const empty = c.spots - c.joined;
  const out = c.joined - c.still;
  // Only the part not already taken back needs explaining.
  const spare = c.kind === 'done' ? Math.round((c.back - out * c.prize) / c.prize) : empty;
  const why = [
    c.kind === 'done' && out > 0 ? `${count(out, 'person', 'people')} didn’t finish` : '',
    spare > 0 ? `${count(spare, 'spot')} never filled` : '',
  ].filter(Boolean);
  const keep =
    c.kind === 'done'
      ? winnersPaid(c)
      : c.joined === 0
        ? 'Nobody joined, so it all comes back to you.'
        : c.joined === 1
          ? 'The person who joined keeps their prize.'
          : `The ${c.joined} people who joined keep their prizes.`;
  return { why: `${why.join(', and ') || 'Some prizes weren’t won'}.`, keep, take: true };
}

function winnersPaid(c: Challenge): string {
  if (c.kind !== 'done') return '';
  if (c.unpaid > 0) {
    return c.unpaid === 1
      ? '1 prize is waiting for its winner to connect a wallet.'
      : `${c.unpaid} prizes are waiting for their winners to connect a wallet.`;
  }
  if (c.paid <= 0) return '';
  const winners = Math.round(c.paid / c.prize);
  return winners === 1 ? 'The winner has been paid.' : `All ${winners} winners have been paid.`;
}

export function noteOf(c: Challenge): string {
  if (c.kind === 'open') {
    const left = count(daysLeft(c.joins_close_at!), 'day');
    return c.joined >= c.spots
      ? `It’s full, and starts in ${left}.`
      : `If it doesn’t fill in ${left}, you can take back the money for the empty spots.`;
  }
  if (c.kind === 'live' && c.first_day) {
    const left = daysBetween(dayKey(), addDays(c.first_day, c.days - 1));
    if (left < 0) return 'It has ended. We count the last photos once the day is over everywhere.';
    const when = left === 0 ? 'today' : left === 1 ? 'tomorrow' : `in ${left} days`;
    return `It ends ${when}. Any prizes nobody wins come back to you then.`;
  }
  if (c.kind === 'done' && c.waiting > 0) {
    return c.waiting === 1
      ? '1 player has a photo waiting for an answer. Their prize stays in the vault until then.'
      : `${c.waiting} players have photos waiting for an answer. Their prizes stay in the vault until then.`;
  }
  return '';
}

/** "Must show running shoes and a watch" as "running shoes and a watch". */
export const bareRule = (rule: string) =>
  rule
    .trim()
    .replace(/^(the photo )?(must|should) (show|include|have)\s*/i, '')
    .replace(/[.!]+$/, '');
export const capital = (text: string) => text && text[0].toUpperCase() + text.slice(1);

/** The separate things a rule asks for, to show as a checklist. */
export const ruleParts = (rule: string) =>
  bareRule(rule)
    .split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i)
    .map((part) => capital(part.trim()))
    .filter(Boolean)
    .slice(0, 4);

export const inviteLink = (id: string) => `https://getstaked.ca/?pool=${id}`;
