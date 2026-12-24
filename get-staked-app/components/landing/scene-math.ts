export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export const mix = (from: number, to: number, t: number) => from + (to - from) * t

/** Smooth step: 0 before `start`, 1 after `end`. */
export const part = (value: number, start: number, end: number) => {
  const t = clamp((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}

export const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** Colour `t` of the way from one RGB colour to another. */
export const blend = (from: number[], to: number[], t: number) =>
  `rgb(${from.map((value, i) => Math.round(mix(value, to[i], t))).join(",")})`
