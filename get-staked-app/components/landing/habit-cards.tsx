"use client"

import { useCallback, useId, useRef, type ComponentType } from "react"
import { BookDrawing } from "./drawings/book"
import type { DrawingProps } from "./drawings/drawing"
import { BenchDrawing, ShowerDrawing, SketchDrawing, WaterDrawing } from "./drawings/habit-pictures"
import { ShoeDrawing } from "./drawings/shoe"
import { clamp, part } from "./scene-math"
import { trailThrough } from "./trail-path"
import { MOTION_OK, useScrollProgress } from "./use-scroll-scene"
import styles from "./sections.module.css"

const POOLS: { name: string; days: number; goal: string; Picture: ComponentType<DrawingProps> }[] = [
  { name: "Gym Warrior", days: 28, goal: "Hit the gym five times a week", Picture: BenchDrawing },
  { name: "Morning Run Club", days: 14, goal: "2 miles before 9am", Picture: ShoeDrawing },
  { name: "Read 30 Pages", days: 21, goal: "30 pages every day", Picture: BookDrawing },
  { name: "Hydration Heroes", days: 14, goal: "8 glasses a day", Picture: WaterDrawing },
  { name: "Daily Sketch Club", days: 30, goal: "Draw something new", Picture: SketchDrawing },
  { name: "Cold Shower Warriors", days: 14, goal: "2 minutes, every morning", Picture: ShowerDrawing },
]

/** Where in the window the cards' top edge is when the arrow sets off. */
const START_LINE = 0.66

interface Trail {
  length: number
  /** Length of trail left behind the arrow. */
  tail: number
  /** How far along the route each card is, in card order. */
  stops: number[]
  /** Distance over which a card reacts to the arrow. */
  reach: number
}

/** The habit cards, with an arrow that weaves over and under them as the page scrolls. */
export function HabitCards() {
  const id = useId()
  const area = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLAnchorElement | null)[]>([])
  const layers = useRef<(SVGSVGElement | null)[]>([])
  const trail = useRef<Trail | null>(null)

  const measure = useCallback(() => {
    const root = area.current
    const nodes = cards.current.filter((node) => node !== null)
    if (!root || !nodes.length) return
    // Offsets, not on-screen boxes: a card may be tilted while this runs.
    const boxes = nodes.map((node) => ({
      x: node.offsetLeft,
      y: node.offsetTop,
      width: node.offsetWidth,
      height: node.offsetHeight,
    }))
    const { left } = root.getBoundingClientRect()
    const { path, order } = trailThrough(boxes, { left: -left, right: document.documentElement.clientWidth - left })

    layers.current.forEach((layer) =>
      layer?.querySelectorAll("[data-route]").forEach((node) => node.setAttribute("d", path)),
    )
    // Every other card on the route has the arrow in front of it. The rest cover it.
    const over = order.filter((_, step) => step % 2 === 0)
    layers.current[1]?.querySelectorAll("[data-over]").forEach((node, i) => {
      const box = boxes[over[i]]
      if (!box) return
      for (const key of ["x", "y", "width", "height"] as const) node.setAttribute(key, String(box[key]))
    })

    const route = layers.current[0]?.querySelector<SVGPathElement>("[data-route]")
    if (!route) return
    const length = route.getTotalLength()
    const samples = Array.from({ length: 241 }, (_, i) => {
      const at = (length * i) / 240
      const { x, y } = route.getPointAtLength(at)
      return { at, x, y }
    })
    trail.current = {
      length,
      tail: Math.min(length * 0.45, Math.max(700, boxes[0].width * 2.4)),
      reach: boxes[0].width * 0.95,
      stops: boxes.map(({ x, y, width, height }) => {
        // The middle of the stretch that lies on this card, so a loop counts as one visit.
        const on = samples.filter((p) => p.x > x && p.x < x + width && p.y > y && p.y < y + height)
        return on.length ? (on[0].at + on.at(-1)!.at) / 2 : -Infinity
      }),
    }
  }, [])

  const read = useCallback(() => {
    const root = area.current
    if (!root) return 0
    const { top, height } = root.getBoundingClientRect()
    return clamp((window.innerHeight * START_LINE - top) / (height + window.innerHeight * 0.2))
  }, [])

  const draw = useCallback((progress: number) => {
    const route = layers.current[0]?.querySelector<SVGPathElement>("[data-route]")
    if (!trail.current || !route) return
    const { length, tail, stops, reach } = trail.current
    const head = progress * (length + tail)
    const tip = Math.min(head, length)
    const point = route.getPointAtLength(tip)
    const before = route.getPointAtLength(Math.max(0, tip - 6))
    const angle = (Math.atan2(point.y - before.y, point.x - before.x) * 180) / Math.PI

    layers.current.forEach((layer) => {
      if (!layer) return
      layer.style.visibility = progress > 0 && progress < 1 ? "visible" : "hidden"
      const shown = layer.querySelector("[data-shown]")
      shown?.setAttribute("stroke-dasharray", `${tail} ${length + tail * 2}`)
      shown?.setAttribute("stroke-dashoffset", String(tail - head))
      layer
        .querySelector("[data-arrow]")
        ?.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) rotate(${angle.toFixed(1)})`)
    })

    // Each card lifts and tips as the arrow goes by, then settles back.
    cards.current.forEach((node, i) => {
      if (!node) return
      const near = 1 - part(Math.abs(head - stops[i]), 0, reach)
      const lean = i % 2 ? 1 : -1
      node.style.transform = near
        ? `translateY(${(-12 * near).toFixed(2)}px) rotate(${(2.4 * near * lean).toFixed(2)}deg) scale(${(1 + 0.025 * near).toFixed(4)})`
        : ""
    })
  }, [])

  useScrollProgress({ queries: MOTION_OK, read, draw, measure, glide: 130 })

  const layer = (index: 0 | 1) => (
    <svg
      ref={(node) => {
        layers.current[index] = node
      }}
      aria-hidden="true"
      className={styles.trail}
      style={{ visibility: "hidden" }}
    >
      <mask id={`${id}shown${index}`} maskUnits="userSpaceOnUse" x="-2000" y="-1000" width="8000" height="9000">
        <path data-route="" data-shown="" fill="none" stroke="#fff" strokeWidth="24" />
      </mask>
      {index === 1 && (
        <clipPath id={`${id}over`}>
          {POOLS.slice(0, Math.ceil(POOLS.length / 2)).map(({ name }) => (
            <rect key={name} data-over="" />
          ))}
        </clipPath>
      )}
      <g clipPath={index === 1 ? `url(#${id}over)` : undefined}>
        <g mask={`url(#${id}shown${index})`} fill="none" strokeLinecap="round" strokeDasharray="16 17">
          <path data-route="" stroke="#fff" strokeWidth="14" />
          <path data-route="" stroke="#D32F3B" strokeWidth="7" />
        </g>
        <g data-arrow="" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-16 -19L8 0L-16 19" stroke="#fff" strokeWidth="20" />
          <path d="M-16 -19L8 0L-16 19" stroke="#D32F3B" strokeWidth="11" />
        </g>
      </g>
    </svg>
  )

  return (
    <div ref={area} className={styles.cardsArea}>
      {layer(0)}
      <div className={styles.cards}>
        {POOLS.map(({ name, days, goal, Picture }, i) => (
          <a
            key={name}
            ref={(node) => {
              cards.current[i] = node
            }}
            href="#join"
            className={styles.card}
          >
            <div className={styles.cardPicture}>
              <Picture label={null} />
            </div>
            <div className={styles.cardText}>
              <div className={styles.cardHead}>
                <span className={styles.cardName}>{name}</span>
                <span className={styles.cardDays}>{days} days</span>
              </div>
              <div className={styles.cardGoal}>{goal}</div>
            </div>
          </a>
        ))}
      </div>
      {layer(1)}
    </div>
  )
}
