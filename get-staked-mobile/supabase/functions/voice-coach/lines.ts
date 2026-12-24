// What the coach says. The app shows these words and the voice-coach function speaks
// them, so both read from this one file. Joining is free: nothing here mentions losing money.

export type Persona = 'drill_sergeant' | 'hype_beast' | 'gentle_guide';
/** `todo`: no photo yet today. `done`: today's square is green. */
export type Moment = 'todo' | 'done';

const WORDS =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const say = (n: number) => WORDS[n] ?? String(n);
const cap = (text: string) => text[0].toUpperCase() + text.slice(1);

const LINES: Record<Persona, Record<'first' | Moment | 'firstDone', (n: number) => string>> = {
  hype_beast: {
    first: () => 'Day one! Let’s see that photo!',
    todo: (n) => `${cap(say(n))} ${n === 1 ? 'day down' : 'days straight'}! Go get number ${say(n + 1)}!`,
    firstDone: () => 'Day one, done! Same time tomorrow?',
    done: (n) => `${cap(say(n))}! Same time tomorrow?`,
  },
  drill_sergeant: {
    first: () => 'Day one. I haven’t seen your proof. Move.',
    todo: (n) => `${cap(say(n))} ${n === 1 ? 'day' : 'days'}. Day ${say(n + 1)} won’t photograph itself. Move.`,
    firstDone: () => 'Day one, done. Same again tomorrow.',
    done: (n) => `Day ${say(n)}, done. Don’t be late tomorrow.`,
  },
  gentle_guide: {
    first: () => 'Day one. One small step is enough.',
    todo: (n) => `${cap(say(n))} ${n === 1 ? 'day' : 'days'} so far. Whenever you’re ready, take today’s photo.`,
    firstDone: () => 'That’s day one. Rest easy, and see you tomorrow.',
    done: (n) => `That’s ${say(n)} days. Well done. See you tomorrow.`,
  },
};

/** A few words of each coach, for choosing between them. */
export function coachSample(persona: Persona, streak: number, hoursLeft: number): string {
  if (persona === 'drill_sergeant') {
    return `You’ve got ${say(hoursLeft)} ${hoursLeft === 1 ? 'hour' : 'hours'}. Move.`;
  }
  return persona === 'gentle_guide' ? 'One small step tonight.' : `Go get number ${say(streak + 1)}!`;
}

export function coachLine(persona: Persona, moment: Moment, streak: number): string {
  const lines = LINES[persona] ?? LINES.hype_beast;
  if (moment === 'done') return streak <= 1 ? lines.firstDone(1) : lines.done(streak);
  return streak < 1 ? lines.first(0) : lines.todo(streak);
}
