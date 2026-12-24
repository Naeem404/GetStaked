// Days are written YYYY-MM-DD, on the phone's own clock.

export function dayKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Midday, so a clock change never moves a date to the day before.
const toDate = (day: string) => new Date(`${day}T12:00:00`);

export function addDays(day: string, by: number): string {
  const date = toDate(day);
  date.setDate(date.getDate() + by);
  return dayKey(date);
}

/** Whole days from one day to a later one. */
export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

/** Five weeks of days, Monday first, with today in the last one. */
export function monthOf(today: string): string[] {
  const weekday = (toDate(today).getDay() + 6) % 7;
  const start = addDays(today, -weekday - 28);
  return Array.from({ length: 35 }, (_, i) => addDays(start, i));
}

/** Which day of the current streak this was, or null if it was before it. */
export function streakDay(day: string, today: string, streak: number, todayDone: boolean): number | null {
  const last = todayDone ? today : addDays(today, -1);
  const number = streak - daysBetween(day, last);
  return number >= 1 && number <= streak ? number : null;
}

export function dayTitle(day: string, today: string): string {
  const ago = daysBetween(day, today);
  return ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`;
}

export const dayName = (day: string) =>
  toDate(day).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });

export const shortDay = (day: string) =>
  toDate(day).toLocaleDateString('en', { day: 'numeric', month: 'short' });

/** How long ago something today was, in a couple of words. */
export function ago(when: string): string {
  const minutes = Math.floor((Date.now() - new Date(when).getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} hr ago` : 'yesterday';
}
