"use client"

import { useCallback, useRef } from "react"
import { DAY_STEPS } from "./day-steps"
import { DaySceneDrawing } from "./drawings/day-scene"
import { blend, clamp, mix, part, toRgb } from "./scene-math"
import { useScrollScene, type SceneLayout } from "./use-scroll-scene"
import styles from "./day.module.css"

type PartName =
  | "stars" | "moon" | "sun" | "clouds" | "far" | "near" | "grd" | "frt" | "house"
  | "shoe" | "dash" | "phone" | "shutter" | "flash" | "badge" | "tick"

interface Pieces {
  parts: Record<PartName, SVGElement>
  stretch: SVGElement[]
  windows: SVGElement[]
  friends: SVGElement[]
}

/** One colour per scene: morning, photo, sunset, midnight. */
const COLORS = {
  sky: DAY_STEPS.map((step) => toRgb(step.sky)),
  far: ["#F7B79C", "#93C7E8", "#C94A5E", "#2B3456"].map(toRgb),
  near: ["#EE9A8B", "#73B1DA", "#A93C58", "#242C4A"].map(toRgb),
  grd: ["#2FA394", "#2FA394", "#7E3352", "#1C5C58"].map(toRgb),
  frt: ["#4C5678", "#4C5678", "#5E2B4A", "#153F44"].map(toRgb),
}
const WINDOW_TONES = ["#2A3048", "#1B7F50", "#27B064", "#5BE88C"]
const CLOCK_MINUTES = [420, 460, 1080, 1440]

/**
 * Phones show a narrower slice of the scene, so the sun and moon keep closer to the middle. They also
 * show more ground at the bottom, so things have to wait further down to be out of sight.
 */
const STAGING = {
  wide: { sunX: [690, 1180, 1130, 1200], sunY: [330, 100, 300, 660], moonX: 1190, moonY: 110, phone: 760, carried: 780, friends: 460, left: 520, house: 640, slide: 60 },
  stacked: { sunX: [720, 720, 1090, 1130], sunY: [330, 70, 300, 660], moonX: 1096, moonY: 62, phone: 1100, carried: 1100, friends: 760, left: 760, house: 900, slide: 20 },
}

const move = (node: SVGElement, x: number, y: number, rest = "") =>
  node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})${rest}`)

/** One day with Get Staked, from a morning run to midnight, played by scrolling the page. */
export function DayScroll() {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const clock = useRef<HTMLDivElement>(null)
  const hint = useRef<HTMLDivElement>(null)
  const steps = useRef<(HTMLElement | null)[]>([])
  const pieces = useRef<Pieces | null>(null)
  const staging = useRef(STAGING.wide)

  const findPieces = useCallback(() => {
    const root = scene.current
    if (!pieces.current && root) {
      const all = (selector: string) => [...root.querySelectorAll<SVGElement>(selector)]
      pieces.current = {
        parts: Object.fromEntries(all("[data-part]").map((node) => [node.dataset.part, node])) as Pieces["parts"],
        stretch: all("[data-stretch]"),
        windows: all("[data-window]"),
        friends: all("[data-friend]"),
      }
    }
    return pieces.current
  }, [])

  const measure = useCallback(
    (layout: SceneLayout) => {
      const found = findPieces()
      if (!found || !stage.current || !scene.current) return
      // The hills are drawn for a 1280 canvas. Widen them when more than that is in view.
      const stageBox = stage.current.getBoundingClientRect()
      const sceneBox = scene.current.getBoundingClientRect()
      const unit = sceneBox.width / 1280
      const left = (stageBox.left - sceneBox.left) / unit
      const right = (stageBox.right - sceneBox.left) / unit
      // On squarer screens the scene is cropped at the side, so keep the sun and moon inside it.
      const plan = STAGING[layout]
      staging.current = {
        ...plan,
        sunX: plan.sunX.map((x) => Math.min(x, right - 70)),
        moonX: Math.min(plan.moonX, right - 60),
      }
      const wider = Math.max(1, (640 - left) / 750, (right - 640) / 730)
      found.stretch.forEach((node) =>
        node.setAttribute("transform", `translate(640 0) scale(${wider.toFixed(3)} 1) translate(-640 0)`),
      )
    },
    [findPieces],
  )

  const draw = useCallback(
    (p: number) => {
      const found = findPieces()
      if (!found || !stage.current) return
      const { parts, windows, friends } = found

      // s is the scene: 0 morning run, 1 photo, 2 friends, 3 midnight. It rests on each one.
      const s = part(p, 0.06, 0.26) + part(p, 0.42, 0.62) + part(p, 0.72, 0.94)
      const from = Math.min(2, Math.floor(s))
      const at = (list: number[]) => mix(list[from], list[from + 1], s - from)
      const tone = (list: number[][]) => blend(list[from], list[from + 1], s - from)

      stage.current.style.background = tone(COLORS.sky)
      parts.far.setAttribute("fill", tone(COLORS.far))
      parts.near.setAttribute("fill", tone(COLORS.near))
      parts.grd.setAttribute("fill", tone(COLORS.grd))
      parts.frt.setAttribute("fill", tone(COLORS.frt))

      // The view tilts down for the photo, so the shoe sits inside the phone's screen.
      const tilt = part(s, 0.15, 0.95) * (1 - part(s, 1.05, 1.7))
      move(parts.far, -s * 14, -tilt * 40)
      move(parts.near, -s * 24, -tilt * 90)
      move(parts.grd, -s * 34, -tilt * 130)
      move(parts.frt, 0, -tilt * 150)

      const { sunX, sunY, moonX, moonY, ...below } = staging.current
      move(parts.sun, at(sunX), at(sunY) - Math.sin(Math.PI * clamp(s)) * 60)
      move(parts.moon, moonX, mix(520, moonY, part(s, 2.35, 3)))
      parts.moon.setAttribute("opacity", String(part(s, 2.35, 2.7)))
      parts.stars.setAttribute("opacity", String(part(s, 2.5, 3)))
      parts.clouds.setAttribute("opacity", String(part(s, 0.3, 0.9) * (1 - part(s, 1.3, 1.8))))
      move(parts.clouds, -s * 60, 0)

      // The phone rises around the real shoe, takes the picture, then carries it away.
      const away = part(s, 1.02, 1.55) * below.carried
      move(parts.phone, 0, mix(below.phone, 0, part(s, 0.25, 1)) + away)
      move(parts.shoe, 0, away - part(s, 0.15, 0.95) * 150)
      parts.dash.setAttribute("opacity", String(1 - part(s, 0.2, 0.7)))
      const snap = part(p, 0.275, 0.3)
      parts.flash.setAttribute("opacity", String(snap * (1 - part(p, 0.3, 0.335))))
      parts.shutter.setAttribute("r", String(27 - 8 * snap * (1 - part(p, 0.3, 0.33))))

      friends.forEach((node, i) => {
        const up = part(s, 1.35 + i * 0.09, 1.82 + i * 0.09)
        const down = part(s, 2.05 + i * 0.05, 2.5 + i * 0.05)
        move(node, 0, mix(below.friends, 0, up) + down * below.left)
      })

      // Today's green square: earned on the phone, seen by friends, then today's window at midnight.
      const pop = part(p, 0.32, 0.36)
      const bounce = pop * (1 + 0.25 * Math.sin(Math.PI * pop))
      const seen = part(s, 1.05, 1.8)
      const home = part(s, 2.25, 2.98)
      move(
        parts.badge,
        mix(mix(1066, 900, seen), 1026, home),
        mix(mix(130, 150, seen), 480, home) - Math.sin(Math.PI * home) * 90,
        ` rotate(${(8 * (1 - home)).toFixed(1)}) scale(${(bounce * mix(1, 0.3478, home)).toFixed(3)})`,
      )
      parts.tick.setAttribute("opacity", String(1 - part(s, 2.8, 2.98)))

      move(parts.house, 0, mix(below.house, 0, part(s, 2.2, 2.8)))
      const others = windows.length - 1
      const lit = part(s, 2.62, 2.96) * others
      windows.forEach((node, i) => {
        const on = i < lit && i < others
        node.setAttribute("fill", WINDOW_TONES[on ? Number(node.dataset.window) : 0])
      })

      const minutes = Math.round(at(CLOCK_MINUTES))
      const hour = Math.floor(minutes / 60) % 24
      if (clock.current) {
        const text = `${((hour + 11) % 12) + 1}:${String(minutes % 60).padStart(2, "0")}${hour < 12 ? "am" : "pm"}`
        if (clock.current.textContent !== text) clock.current.textContent = text
      }
      if (copy.current) copy.current.style.color = s > 2.42 ? "#fff" : ""
      if (hint.current) hint.current.style.opacity = String(1 - part(p, 0.01, 0.05))
      steps.current.forEach((node, i) => {
        if (!node) return
        const distance = s - i
        node.style.opacity = String(clamp(1 - Math.abs(distance) * 2.6))
        node.style.transform = `translateY(${(-distance * below.slide).toFixed(1)}px)`
      })
    },
    [findPieces],
  )

  useScrollScene(track, draw, { glide: 110, measure })

  return (
    <div ref={track} className={styles.track}>
      <div ref={stage} className={styles.stage}>
        <div className={styles.units}>
          <div ref={scene} className={styles.scene}>
            <DaySceneDrawing className={styles.sceneDrawing} />
          </div>
          <div ref={copy} className={styles.copy}>
            {/* Repeats the section heading, so it is not read out twice. */}
            <p aria-hidden="true" className={styles.stageTitle}>
              One photo a day. That’s it.
            </p>
            <div ref={clock} aria-hidden="true" className={styles.clock}>
              7:00am
            </div>
            <div className={styles.steps}>
              {DAY_STEPS.map(({ time, title, text }, i) => (
                <div
                  key={time}
                  ref={(node) => {
                    steps.current[i] = node
                  }}
                  className={styles.step}
                  style={{ opacity: i === 0 ? 1 : 0 }}
                >
                  <h3 className={styles.stepTitle}>
                    <span className="sr-only">{time}: </span>
                    {title}
                  </h3>
                  <p className={styles.stepText}>{text}</p>
                </div>
              ))}
            </div>
          </div>
          <div ref={hint} aria-hidden="true" className={styles.hint}>
            Scroll to start the day
          </div>
        </div>
      </div>
    </div>
  )
}
