"use client"

import { useEffect, useImperativeHandle, useRef, useState, type ComponentType, type CSSProperties, type Ref } from "react"
import { BookDrawing } from "@/components/landing/drawings/book"
import type { DrawingProps } from "@/components/landing/drawings/drawing"
import { GymDrawing } from "@/components/landing/drawings/gym"
import { SketchDrawing, WaterDrawing } from "@/components/landing/drawings/habit-pictures"
import { PencilRing } from "@/components/landing/drawings/pencil-ring"
import { ShoeDrawing } from "@/components/landing/drawings/shoe"
import styles from "./auth.module.css"

/** Which photo is being developed: day 1 for a new account, today's for a returning one. */
export type FilmSide = "up" | "in"

export interface AuthFilmHandle {
  /** Roll the film to day 1 or to today. */
  roll: (side: FilmSide) => void
  /** Set how much of the photo has developed, from 0 to 1. */
  develop: (level: number) => void
  /** Shutter flash, then the red pencil circles the finished photo. */
  snap: () => void
  clearRings: () => void
}

const STOP: Record<FilmSide, number> = { up: 1, in: 6 }

const FRAMES: { label: string; Picture?: ComponentType<DrawingProps>; side?: FilmSide; circled?: boolean }[] = [
  { label: "" },
  { label: "Day 1", Picture: ShoeDrawing, side: "up" },
  { label: "Day 2" },
  { label: "Day 10", Picture: WaterDrawing },
  { label: "Day 11", Picture: SketchDrawing },
  { label: "Yesterday", Picture: GymDrawing, circled: true },
  { label: "Today", Picture: BookDrawing, side: "in" },
  { label: "Tomorrow" },
]

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** The strip of film beside the form. Its photo develops as the form is filled in. */
export function AuthFilm({ start, ref }: { start: FilmSide; ref: Ref<AuthFilmHandle> }) {
  // Only the first position comes from React. After that the animation moves the film itself.
  const [first] = useState(STOP[start])
  const strip = useRef<HTMLDivElement>(null)
  const photos = useRef<Partial<Record<FilmSide, HTMLElement>>>({})
  const flashes = useRef<Partial<Record<FilmSide, HTMLElement>>>({})
  const rings = useRef<Partial<Record<FilmSide, SVGPathElement>>>({})
  const film = useRef({
    side: start,
    at: STOP[start],
    from: STOP[start],
    to: STOP[start],
    turn: 1,
    want: 0,
    level: { up: 0, in: 0 },
    speed: 0,
    frame: 0,
    last: 0,
  })

  // The colour rises like developer in a tray, with a ripple that settles when typing stops.
  function pour(now: number) {
    const { side, level, speed } = film.current
    const node = photos.current[side]
    if (!node) return
    const value = level[side]
    if (value >= 0.999) {
      node.style.clipPath = "none"
      return
    }
    if (value <= 0.001) {
      node.style.clipPath = "inset(100% 0 0 0)"
      return
    }
    const { clientWidth: width, clientHeight: height } = node
    const y = height * (1 - value)
    const swell = speed * height * 0.03
    let path = `M0 ${height}`
    for (let i = 0; i <= 24; i++) {
      const wave = Math.sin(i * 0.55 + now / 170) * swell + Math.sin(i * 0.9 - now / 260) * swell * 0.5
      path += `L${((width * i) / 24).toFixed(1)} ${(y + wave).toFixed(1)}`
    }
    node.style.clipPath = `path('${path}L${width} ${height}Z')`
  }

  function tick(now: number) {
    const f = film.current
    const elapsed = f.last ? Math.min(50, now - f.last) : 16
    f.last = now
    const still = reducedMotion()

    if (f.turn < 1) f.turn = still ? 1 : Math.min(1, f.turn + elapsed / 1300)
    const eased = f.turn < 0.5 ? 8 * f.turn ** 4 : 1 - (-2 * f.turn + 2) ** 4 / 2
    f.at = f.from + (f.to - f.from) * eased
    strip.current?.style.setProperty("--i", f.at.toFixed(4))

    const gap = f.want - f.level[f.side]
    f.level[f.side] += still ? gap : gap * (1 - Math.exp(-elapsed / 260))
    f.speed += (Math.min(1, Math.abs(gap) * 5) - f.speed) * (1 - Math.exp(-elapsed / 200))
    const resting = Math.abs(gap) < 0.001 && (still || f.speed < 0.01)
    if (resting) {
      f.level[f.side] = f.want
      f.speed = 0
    }
    pour(now)
    f.frame = resting && f.turn >= 1 ? 0 : requestAnimationFrame(tick)
  }

  function run() {
    if (film.current.frame) return
    film.current.last = 0
    film.current.frame = requestAnimationFrame(tick)
  }

  useImperativeHandle(ref, () => ({
    roll(side) {
      const f = film.current
      if (f.side === side && f.to === STOP[side]) return
      Object.assign(f, { side, from: f.at, to: STOP[side], turn: 0 })
      run()
    },
    develop(level) {
      film.current.want = level
      run()
    },
    snap() {
      const { side } = film.current
      const ring = rings.current[side]
      ring?.setAttribute("opacity", "1")
      ring?.setAttribute("stroke-dashoffset", "0")
      if (reducedMotion()) return
      flashes.current[side]?.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.15 }, { opacity: 0 }], {
        duration: 520,
        delay: 250,
      })
      ring?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 800,
        delay: 500,
        fill: "backwards",
        easing: "cubic-bezier(.5,0,.2,1)",
      })
    },
    clearRings() {
      Object.values(rings.current).forEach((ring) => ring.setAttribute("opacity", "0"))
    },
  }))

  useEffect(() => {
    // The developed area is measured in pixels, so redraw it when the photo changes size.
    const redraw = () => pour(performance.now())
    window.addEventListener("resize", redraw)
    const f = film.current
    return () => {
      window.removeEventListener("resize", redraw)
      cancelAnimationFrame(f.frame)
      f.frame = 0
    }
  }, [])

  return (
    <div ref={strip} aria-hidden="true" className={styles.strip} style={{ "--i": first } as CSSProperties}>
      <div className={styles.roll}>
        {FRAMES.map(({ label, Picture, side, circled }) => (
          <div key={label} className={styles.frame}>
            <div className={styles.shot}>
              {Picture && !side && <Picture label={null} />}
              {Picture && side && (
                <>
                  <div className={styles.negative}>
                    <Picture label={null} />
                  </div>
                  <div
                    ref={(node) => {
                      if (node) photos.current[side] = node
                    }}
                    className={styles.photo}
                  >
                    <Picture label={null} />
                  </div>
                  <div
                    ref={(node) => {
                      if (node) flashes.current[side] = node
                    }}
                    className={styles.flash}
                  />
                </>
              )}
            </div>
            {circled && <PencilRing />}
            {side && (
              <PencilRing
                hidden
                ringRef={(node) => {
                  if (node) rings.current[side] = node
                }}
              />
            )}
            <span className={styles.number}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
