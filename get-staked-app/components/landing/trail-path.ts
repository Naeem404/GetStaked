export interface Box {
  x: number
  y: number
  width: number
  height: number
}

type Point = [number, number]

/** A smooth curve through every point (Catmull-Rom, written as Béziers). */
function smooth(points: Point[]) {
  let path = `M${points[0].map((n) => n.toFixed(1)).join(" ")}`
  for (let i = 0; i < points.length - 1; i++) {
    const [before, from, to, after] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]
    const curve = [
      from[0] + (to[0] - before[0]) / 6,
      from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6,
      to[1] - (after[1] - from[1]) / 6,
      ...to,
    ]
    path += `C${curve.map((n) => n.toFixed(1)).join(" ")}`
  }
  return path
}

/** Once around, starting and ending at the bottom, in the direction of travel. */
const loop = (x: number, y: number, radius: number, direction: number): Point[] =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8].map((step) => {
    const angle = (step / 8) * Math.PI * 2
    return [x + direction * Math.sin(angle) * radius, y + Math.cos(angle) * radius]
  })

/**
 * The arrow's route through the cards. It takes the rows in turns, left to right and then back, and
 * comes in and leaves past the edges of the screen. In one column it swings from side to side.
 * Returns the cards in the order it reaches them.
 */
export function trailThrough(cards: Box[], edge: { left: number; right: number }) {
  const rows: number[][] = []
  cards.forEach((card, i) => {
    const row = rows.at(-1)
    if (row && Math.abs(cards[row[0]].y - card.y) < card.height / 2) row.push(i)
    else rows.push([i])
  })
  const single = rows.every((row) => row.length === 1)

  const points: Point[] = []
  const order: number[] = []
  rows.forEach((row, r) => {
    const direction = r % 2 ? -1 : 1
    const inOrder = direction > 0 ? row : [...row].reverse()
    inOrder.forEach((index) => {
      const { x, y, width, height } = cards[index]
      const step = order.push(index) - 1
      const middle = x + width / 2
      const picture = y + height * 0.38
      if (single) {
        points.push([middle + direction * width * 0.26, picture])
        // Where the trail is in front, slip between the pool's name and its length instead of over them.
        if (step % 2 === 0) points.push([x + width * 0.71, y + height * 0.82], [x + width * 0.7, y + height * 0.96])
      } else if (step % 4 === 0) {
        points.push(...loop(middle, picture, width * 0.21, direction))
      } else {
        points.push([middle, picture + height * (step % 2 ? 0.1 : -0.12)])
      }
    })
    // Swing round the outside of the row to reach the next one.
    if (!single && r < rows.length - 1) {
      const last = cards[inOrder.at(-1)!]
      const next = cards[rows[r + 1][0]]
      const outside = direction > 0 ? Math.min(last.x + last.width + 40, edge.right - 14) : Math.max(last.x - 40, edge.left + 14)
      points.push([outside, (last.y + last.height + next.y) / 2])
    }
  })

  const first = points[0]
  const last = points.at(-1)!
  const leaving = rows.length % 2 ? edge.right + 60 : edge.left - 60
  return {
    path: smooth([[edge.left - 60, first[1] - 60], ...points, [leaving, last[1] + 70]]),
    order,
  }
}
