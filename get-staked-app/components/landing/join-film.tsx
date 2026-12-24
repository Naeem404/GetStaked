"use client"

import { useCallback, useRef } from "react"
import { PencilRing } from "./drawings/pencil-ring"
import { clamp } from "./scene-math"
import { MOTION_OK, useScrollProgress } from "./use-scroll-scene"
import shared from "./landing.module.css"
import styles from "./sections.module.css"

/** The film has stopped by this point, and the camera goes off. */
const SHUTTER = 0.86
/** Scrolling back up past this point loads the camera again. */
const RELOAD = 0.55

/** A blank roll of film that winds in as the page ends, stops on day 1 and gets its first circle. */
export function JoinFilm() {
  const film = useRef<HTMLDivElement>(null)
  const frames = useRef<HTMLDivElement>(null)
  const holes = useRef<(HTMLDivElement | null)[]>([])
  const camera = useRef<SVGSVGElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const ring = useRef<SVGPathElement>(null)
  const width = useRef(0)
  const taken = useRef(false)

  const measure = useCallback(() => {
    width.current = film.current?.offsetWidth ?? 0
  }, [])

  // 0 when the film comes into view, 1 just before the page runs out.
  const read = useCallback(() => {
    if (!film.current) return 0
    const { top } = film.current.getBoundingClientRect()
    const below = document.documentElement.scrollHeight - (top + window.scrollY)
    return clamp((window.innerHeight - top) / (below * 0.92))
  }, [])

  const draw = useCallback((progress: number) => {
    // Fast at first, then slowing to a stop like a hand-wound camera.
    const left = Math.pow(1 - clamp(progress / SHUTTER), 2)
    const shift = left * width.current * 0.95
    if (frames.current) frames.current.style.transform = `translateX(${shift.toFixed(1)}px)`
    holes.current.forEach((node) => {
      if (node) node.style.backgroundPositionX = `${(shift % 33).toFixed(1)}px`
    })

    if (progress < RELOAD && taken.current) {
      taken.current = false
      ring.current?.getAnimations().forEach((animation) => animation.cancel())
      ring.current?.setAttribute("opacity", "0")
    }
    if (progress >= SHUTTER && !taken.current) {
      taken.current = true
      flash.current?.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.15 }, { opacity: 0 }], { duration: 520 })
      camera.current?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.28) rotate(-6deg)", offset: 0.3 }, { transform: "scale(1)" }],
        { duration: 460, easing: "ease-out" },
      )
      ring.current?.setAttribute("opacity", "1")
      ring.current?.setAttribute("stroke-dashoffset", "0")
      ring.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 900,
        delay: 420,
        fill: "backwards",
        easing: "cubic-bezier(.5,0,.2,1)",
      })
    }
  }, [])

  useScrollProgress({ queries: MOTION_OK, read, draw, measure, glide: 130 })

  const edge = (index: 0 | 1) => (
    <div
      ref={(node) => {
        holes.current[index] = node
      }}
      className={styles.joinHoles}
    />
  )

  return (
    <div ref={film} aria-hidden="true" className={styles.joinFilm}>
      {edge(0)}
      <div ref={frames} className={styles.joinFrames}>
        {[1, 2, 3, 4, 5, 6].map((day) => (
          <div key={day} className={styles.joinFrame}>
            <div className={`${styles.joinPhoto} ${day === 1 ? styles.joinPhotoToday : ""}`}>
              {day === 1 && (
                <>
                  <svg ref={camera} viewBox="0 0 80 64" className={styles.camera}>
                    <path
                      d="M6 16H22L28 6H52L58 16H74V58H6Z"
                      fill="none"
                      stroke="#1B2033"
                      strokeWidth="5"
                      strokeLinejoin="round"
                    />
                    <circle cx="40" cy="36" r="13" fill="none" stroke="#1B2033" strokeWidth="5" />
                  </svg>
                  <PencilRing ringRef={ring} hidden />
                </>
              )}
            </div>
            <div className={shared.filmNumber}>{day}</div>
          </div>
        ))}
      </div>
      {edge(1)}
      <div ref={flash} className={styles.joinFlash} />
    </div>
  )
}
