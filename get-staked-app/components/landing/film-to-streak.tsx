"use client"

import { useCallback, useId, useRef, type CSSProperties, type FocusEvent } from "react"
import { BookDrawing } from "./drawings/book"
import { GymDrawing } from "./drawings/gym"
import { PencilRing } from "./drawings/pencil-ring"
import { ShoeDrawing } from "./drawings/shoe"
import { PHOTO_SIZE, WIDE_LAYOUT, filmCamera, type FilmFrame, type FilmLayout } from "./film-camera"
import { HeroText } from "./hero-text"
import { blend, clamp, part, toRgb } from "./scene-math"
import { SiteHeader } from "./site-header"
import { CELL, PITCH, PROVEN_DAYS, STREAK_DAYS, STREAK_LEVELS, STREAK_TONES, cellPosition } from "./streak-data"
import { STREAK_COPY, StreakLegend } from "./streak-text"
import { useScrollScene, type SceneLayout } from "./use-scroll-scene"
import styles from "./landing.module.css"

const FRAMES = [
  { name: "book", number: 13, green: STREAK_TONES[3], Picture: BookDrawing },
  { name: "shoe", number: 11, green: STREAK_TONES[4], Picture: ShoeDrawing },
  { name: "gym", number: 12, green: STREAK_TONES[3], Picture: GymDrawing },
] as const

type FrameName = (typeof FRAMES)[number]["name"]
type FrameParts = { root: HTMLElement; box: HTMLElement; green: HTMLElement; label: HTMLElement }

const TITLE_LINES = ["Every photo", "lights up", "a square."]
const RGB_TONES = STREAK_TONES.map(toRgb)
const TODAY = cellPosition(0)

/** A length in design units. One unit is the CSS variable --u, which scales the scene to the screen. */
const units = (value: number, digits = 2) => `calc(${value.toFixed(digits)} * var(--u))`

const frameTransform = (frame: FilmFrame, degrees: number) =>
  `translate(${units(frame.x)}, ${units(frame.y)}) rotate(${degrees.toFixed(3)}deg) scale(${frame.scale.toFixed(5)})`

const boxStyle = (frame: FilmFrame): CSSProperties => ({
  inset: `${units(frame.insetY, 1)} ${units(frame.insetX, 1)}`,
  borderRadius: units(frame.radius, 1),
})

const labelMargin = (frame: FilmFrame) => units(8 - frame.insetY, 1)

const START = filmCamera(0)

/** Width of the film strip, holes included. */
const FILM_WIDTH = 583

/** The opening and the streak section as one pinned scene: the camera pulls back from the film to the grid. */
export function FilmToStreak() {
  const clipId = useId()
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const heroText = useRef<HTMLDivElement>(null)
  const gridSpace = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  const band = useRef<SVGPathElement>(null)
  const clip = useRef<SVGPathElement>(null)
  const holes = useRef<SVGPathElement>(null)
  const grid = useRef<SVGGElement>(null)
  const today = useRef<SVGRectElement>(null)
  const ring = useRef<SVGPathElement>(null)
  const streak = useRef<HTMLSpanElement>(null)
  const proven = useRef<HTMLSpanElement>(null)
  const cells = useRef<(SVGRectElement | null)[]>([])
  const shown = useRef<number[]>([])
  const lines = useRef<(HTMLElement | null)[]>([])
  const rises = useRef<(HTMLElement | null)[]>([])
  const frames = useRef<Partial<Record<FrameName, FrameParts>>>({})
  const layout = useRef<FilmLayout>(WIDE_LAYOUT)

  const measure = useCallback((mode: SceneLayout) => {
    const outer = stage.current
    const inner = scene.current
    if (!outer || !inner) return

    if (mode === "wide") {
      outer.style.removeProperty("--u")
      const stageBox = outer.getBoundingClientRect()
      const sceneBox = inner.getBoundingClientRect()
      const unit = sceneBox.width / 1280
      layout.current = {
        ...WIDE_LAYOUT,
        bleed: {
          left: Math.max(0, (sceneBox.left - stageBox.left) / unit),
          right: Math.max(0, (stageBox.right - sceneBox.right) / unit),
        },
      }
    } else if (heroText.current && gridSpace.current) {
      // Phones: the film fills what the opening text leaves free, and the grid lands in its own space.
      const { offsetWidth: width, offsetHeight: height } = outer
      const top = heroText.current.offsetTop + heroText.current.offsetHeight + 26
      const fits = Math.min((width * 0.98) / FILM_WIDTH, ((height - top) * 1.35) / PHOTO_SIZE, 1.1)
      const unit = Math.max(fits, (width * 0.74) / FILM_WIDTH)
      const middle = width / 2 / unit
      const space = gridSpace.current
      const square = space.offsetWidth / ((TODAY.column * PITCH + CELL) / CELL)
      const pitch = (square * PITCH) / CELL
      outer.style.setProperty("--u", `${unit}px`)
      layout.current = {
        photo: { x: middle, y: (top + 22) / unit + PHOTO_SIZE / 2 },
        square: {
          size: square / unit,
          x: (space.offsetLeft + space.offsetWidth - square / 2) / unit,
          y: (space.offsetTop + TODAY.row * pitch + square / 2) / unit,
        },
        bleed: { left: Math.max(0, middle - 1000), right: Math.max(0, middle - 480) },
        top: top / unit,
      }
    }
    outer.dataset.ready = ""
  }, [])

  const draw = useCallback((p: number) => {
    const camera = filmCamera(p, layout.current)

    band.current?.setAttribute("d", camera.band)
    clip.current?.setAttribute("d", camera.band)
    holes.current?.setAttribute("d", camera.holes)
    grid.current?.setAttribute("transform", camera.grid)
    if (scene.current) {
      scene.current.style.clipPath = camera.top === null ? "" : `inset(${units(camera.top, 1)} -100vw -200vh -100vw)`
    }
    if (hero.current) {
      hero.current.style.transform = `translateY(${units(camera.heroShift, 1)})`
      // Covered by the film, so it must not catch clicks. It stays focusable: see showHero.
      hero.current.style.pointerEvents = camera.covered ? "none" : ""
    }
    ring.current?.setAttribute("stroke-dashoffset", String(camera.ring.offset))
    ring.current?.setAttribute("opacity", String(camera.ring.opacity))

    for (const { name } of FRAMES) {
      const parts = frames.current[name]
      const frame = camera.frames[name]
      if (!parts) continue
      parts.root.style.visibility = frame.hidden ? "hidden" : "visible"
      if (frame.hidden) continue
      parts.root.style.transform = frameTransform(frame, camera.degrees)
      parts.root.style.opacity = String(frame.opacity)
      Object.assign(parts.box.style, boxStyle(frame))
      parts.green.style.opacity = String(frame.green)
      parts.label.style.opacity = String(frame.label)
      parts.label.style.marginTop = labelMargin(frame)
    }

    // Light spreads back through the days, starting from today.
    const front = Math.pow(clamp((p - 0.54) / 0.4), 1.5) * 172
    let streakDays = 0
    let provenDays = 0
    let unbroken = true
    STREAK_LEVELS.forEach((level, i) => {
      const arrived = (i === 0 && camera.todayGreen >= 1) || (i === 1 && camera.yesterdayGreen >= 1)
      const lit = arrived ? 1 : part(front, i, i + 24)
      if (level && lit > 0.5) {
        provenDays++
        if (unbroken) streakDays++
      } else {
        unbroken = false
      }
      const step = Math.round(lit * 40)
      if (shown.current[i] === step) return
      shown.current[i] = step
      cells.current[i]?.setAttribute("fill", blend(RGB_TONES[0], RGB_TONES[level], step / 40))
    })
    today.current?.setAttribute("opacity", String(part(p, 0.8, 0.9)))
    if (streak.current) streak.current.textContent = String(streakDays)
    if (proven.current) proven.current.textContent = String(provenDays)

    // The words arrive while the camera is still settling, so there is never an empty moment.
    lines.current.forEach((line, i) => {
      if (line) line.style.transform = `translateY(${(112 * (1 - part(p, 0.52 + i * 0.035, 0.7 + i * 0.035))).toFixed(1)}%)`
    })
    rises.current.forEach((block, i) => {
      if (!block) return
      const order = Math.min(i, 2)
      const risen = part(p, 0.64 + order * 0.05, 0.8 + order * 0.05)
      block.style.opacity = String(risen)
      block.style.transform = `translateY(${(18 * (1 - risen)).toFixed(1)}px)`
    })
  }, [])

  useScrollScene(track, draw, { glide: 120, measure })

  // Tabbing back up to a link that the film has covered brings the opening back into view.
  const showHero = (event: FocusEvent) => {
    if (track.current && (event.target as HTMLElement).matches(":focus-visible")) {
      window.scrollTo({ top: track.current.offsetTop })
    }
  }

  return (
    <div ref={track} className={styles.filmTrack}>
      <div className={styles.stage}>
        <div ref={stage} className={styles.stageUnits}>
          <div ref={hero} className={styles.stageHero} onFocus={showHero}>
            <SiteHeader />
            <div ref={heroText} className={styles.stageHeroText}>
              <HeroText />
            </div>
          </div>

          <div ref={scene} className={styles.scene}>
            <svg aria-hidden="true" viewBox="0 0 1280 800" className={styles.sceneDrawing}>
              <clipPath id={clipId}>
                <path ref={clip} d={START.band} />
              </clipPath>
              <path ref={band} d={START.band} fill="#1B2033" />
              <g clipPath={`url(#${clipId})`}>
                <g ref={grid} transform={START.grid}>
                  {STREAK_LEVELS.map((_, daysAgo) => {
                    const { column, row } = cellPosition(daysAgo)
                    return (
                      <rect
                        key={daysAgo}
                        ref={(node) => {
                          cells.current[daysAgo] = node
                        }}
                        x={(column - TODAY.column) * PITCH - CELL / 2}
                        y={(row - TODAY.row) * PITCH - CELL / 2}
                        width={CELL}
                        height={CELL}
                        rx="3"
                        fill={STREAK_TONES[0]}
                      />
                    )
                  })}
                  <rect
                    ref={today}
                    x={-CELL / 2}
                    y={-CELL / 2}
                    width={CELL}
                    height={CELL}
                    rx="3"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                    opacity="0"
                  />
                </g>
              </g>
              <path ref={holes} d={START.holes} stroke="#F4F7FC" strokeWidth="20" strokeDasharray="15 18" fill="none" />
            </svg>

            {FRAMES.map(({ name, number, green, Picture }) => {
              const frame = START.frames[name]
              return (
                <div
                  key={name}
                  ref={(node) => {
                    if (!node) return
                    const find = (part: string) => node.querySelector<HTMLElement>(`[data-part=${part}]`)!
                    frames.current[name] = { root: node, box: find("box"), green: find("green"), label: find("label") }
                  }}
                  className={styles.sceneFrame}
                  style={{ transform: frameTransform(frame, START.degrees) }}
                >
                  <div data-part="box" className={styles.sceneFrameBox} style={boxStyle(frame)}>
                    <Picture />
                    <div data-part="green" className={styles.sceneFrameGreen} style={{ background: green }} />
                  </div>
                  {name === "gym" && <PencilRing ringRef={ring} />}
                  <div data-part="label" className={styles.sceneFrameLabel} style={{ marginTop: labelMargin(frame) }}>
                    {number}
                  </div>
                </div>
              )
            })}
          </div>

          <div className={styles.stageStreak}>
            <div className={styles.stageStreakText}>
              <h2 className={styles.stageTitle}>
                {TITLE_LINES.map((line, i) => (
                  <span key={line} className={styles.lineMask}>
                    <span
                      ref={(node) => {
                        lines.current[i] = node
                      }}
                      className={styles.line}
                    >
                      {line}{" "}
                    </span>
                  </span>
                ))}
              </h2>
              <p
                ref={(node) => {
                  rises.current[0] = node
                }}
                className={`${styles.stageLead} ${styles.rise}`}
              >
                {STREAK_COPY}
              </p>
              <div
                ref={(node) => {
                  rises.current[1] = node
                }}
                className={`${styles.stageStats} ${styles.rise}`}
              >
                <span className="sr-only">
                  {STREAK_DAYS} day streak, {PROVEN_DAYS} days proven
                </span>
                <div aria-hidden="true">
                  <span ref={streak} className={`${styles.stageStatNumber} ${styles.statStreak}`}>
                    0
                  </span>{" "}
                  day streak
                </div>
                <div aria-hidden="true">
                  <span ref={proven} className={styles.stageStatNumber}>
                    0
                  </span>{" "}
                  days proven
                </div>
              </div>
            </div>
            <div
              ref={(node) => {
                rises.current[2] = node
              }}
              className={`${styles.stageGridEnds} ${styles.rise}`}
            >
              <span>21 weeks ago</span>
              <span>Today</span>
            </div>
            {/* Phones only: holds the place where the camera sets the grid down. */}
            <div ref={gridSpace} className={styles.gridSpace} />
            <div
              ref={(node) => {
                rises.current[3] = node
              }}
              className={`${styles.stageGridKey} ${styles.rise}`}
            >
              <StreakLegend />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
