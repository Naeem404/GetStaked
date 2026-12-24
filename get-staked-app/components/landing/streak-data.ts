/** Sample streak, newest day first: 0 is a missed day, 4 is the brightest green. */
export const STREAK_LEVELS = [
  3,4,3,2,3,4,3,3,4,3,3,3,0,3,2,3,0,3,3,4,3,0,3,2,4,3,4,3,3,3,3,3,2,3,3,3,2,3,2,3,3,3,2,2,2,3,2,3,2,
  2,3,3,2,2,3,3,3,3,3,3,0,2,2,3,0,2,2,2,0,2,3,2,3,0,3,3,1,3,2,3,2,1,0,2,2,3,3,3,3,2,2,2,2,2,2,0,2,1,
  2,3,2,2,2,2,1,2,2,2,1,0,2,2,1,1,1,0,2,1,2,1,1,2,1,1,2,0,1,2,0,1,1,1,2,2,0,0,1,2,1,1,1,1,1,0,1,1,1,
]

export const STREAK_TONES = ["#2A3048", "#14503A", "#1B7F50", "#27B064", "#5BE88C"]

/** Square size and spacing inside the grid drawing. */
export const CELL = 13.5
export const PITCH = 17

/** Column and row of a day. Weeks run left to right, and today is the third square of the last week. */
export function cellPosition(daysAgo: number) {
  const slot = 21 * 7 + 2 - daysAgo
  return { column: Math.floor(slot / 7), row: slot % 7 }
}

export const STREAK_DAYS = STREAK_LEVELS.findIndex((level) => level === 0)
export const PROVEN_DAYS = STREAK_LEVELS.filter((level) => level > 0).length
