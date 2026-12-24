import { clamp, mix, part } from "./scene-math"

/**
 * The camera move from the film strip to the streak grid.
 *
 * Pure maths, in the design's own 1280 x 800 units, so the server can render the first
 * picture and the browser can carry on from it.
 */

/** Where the move starts and ends. All lengths are in design units. */
export interface FilmLayout {
  /** Centre of today's photo on the film. The photo is always PHOTO_SIZE across. */
  photo: { x: number; y: number }
  /** Today's square in the finished grid. */
  square: { size: number; x: number; y: number }
  /** Extra width the film must cover left and right of the 1280 canvas. */
  bleed: { left: number; right: number }
  /** On phones the film starts below the text: nothing shows above this line at first. */
  top: number | null
}

export const PHOTO_SIZE = 464

/** The approved 1280 x 800 design. */
export const WIDE_LAYOUT: FilmLayout = {
  photo: { x: 925.7, y: 469.3 },
  square: { size: 20.323, x: 1206.6, y: 350.4 },
  bleed: { left: 0, right: 0 },
  top: null,
}

/** Half the length of the film strip. The odd part is a whole number of holes, so they stay in place. */
const REACH = 900 + 33 * 60

export interface FilmFrame {
  hidden: boolean
  x: number
  y: number
  scale: number
  opacity: number
  insetX: number
  insetY: number
  radius: number
  green: number
  label: number
}

export function filmCamera(progress: number, layout: FilmLayout = WIDE_LAYOUT) {
  const { photo, square, bleed } = layout
  // One camera move drives everything. The size changes by the same ratio per step, and the
  // position follows the size, so it reads as a single pull-back with no stops.
  const t = clamp((progress - 0.02) / 0.8)
  const pull = 0.5 - 0.5 * Math.cos(Math.PI * t)
  const size = PHOTO_SIZE * Math.pow(square.size / PHOTO_SIZE, pull)
  const near = (size - square.size) / (PHOTO_SIZE - square.size)
  const x = mix(square.x, photo.x, near)
  const y = mix(square.y, photo.y, near)
  const degrees = 4 * (1 - part(t, 0, 0.62))
  const cos = Math.cos((degrees * Math.PI) / 180)
  const sin = Math.sin((degrees * Math.PI) / 180)

  // The film widens until it is the dark background of the next section.
  const wide = part(t, 0.06, 0.72)
  const left = mix(291.5, 1080 + bleed.left, wide)
  const right = mix(291.5, 560 + bleed.right, wide)
  const at = (px: number, py: number) =>
    `${(photo.x + px * cos - py * sin).toFixed(1)} ${(photo.y + px * sin + py * cos).toFixed(1)}`

  // Film frames settle from film spacing to grid spacing, then turn into their squares.
  const fit = part(pull, 0, 0.42)
  const todayGreen = part(pull, 0.5, 0.8)
  const yesterdayGreen = part(pull, 0.56, 0.86)
  const frame = (offset: number, height: number, green: number, gone: number): FilmFrame => ({
    hidden: green >= 1 || gone >= 1,
    x: x - offset * size * sin,
    y: y + offset * size * cos,
    scale: size / PHOTO_SIZE,
    opacity: 1 - gone,
    insetX: mix(0, 15.5, fit),
    insetY: mix((PHOTO_SIZE - height) / 2, 0, fit),
    radius: 103 * part(pull, 0.12, 0.6),
    green,
    label: 1 - part(t, 0.04, 0.24),
  })

  return {
    degrees,
    band: `M${at(-left, -REACH)}L${at(right, -REACH)}L${at(right, REACH)}L${at(-left, REACH)}Z`,
    holes: `M${at(-left + 22, -REACH)}L${at(-left + 22, REACH)}M${at(right - 22, -REACH)}L${at(right - 22, REACH)}`,
    // The grid sits on the film at the photo's own scale, with today's square exactly under the photo.
    grid: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${degrees.toFixed(3)}) scale(${(size / 13.5).toFixed(4)})`,
    // On phones the film's top edge rises over the text as the camera pulls back.
    top: layout.top === null ? null : mix(layout.top, -400, part(t, 0.04, 0.5)),
    heroShift: -90 * part(t, 0, 0.7),
    covered: wide >= 1,
    ring: { offset: part(pull, 0.2, 0.56), opacity: 1 - part(pull, 0.5, 0.57) },
    todayGreen,
    yesterdayGreen,
    frames: {
      book: frame(mix(1.018, 1.5, fit), 412.5, 0, part(t, 0.05, 0.3)),
      shoe: frame(-mix(1.018, PITCH_RATIO, fit), 412.5, yesterdayGreen, 0),
      gym: frame(0, 464, todayGreen, 0),
    },
  }
}

/** Distance between two grid squares, measured in squares. */
const PITCH_RATIO = 17 / 13.5
