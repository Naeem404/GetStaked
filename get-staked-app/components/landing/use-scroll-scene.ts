import { useCallback, useEffect, type RefObject } from "react"

/**
 * When the scenes are pinned, and how they are laid out. Everyone else (reduced motion, very
 * small windows, phones on their side) gets the still sections.
 * Keep both in step with the media queries in the stylesheets.
 */
export const WIDE_QUERY =
  "(min-width: 1000px) and (min-height: 560px) and (min-aspect-ratio: 21/20) and (prefers-reduced-motion: no-preference)"
export const STACKED_QUERY =
  "(min-width: 340px) and (min-height: 500px) and (max-aspect-ratio: 1049/1000) and (prefers-reduced-motion: no-preference)"

export type SceneLayout = "wide" | "stacked"

/** For animations that run at any screen size. */
export const MOTION_OK = ["(prefers-reduced-motion: no-preference)"]

interface ScrollProgress {
  /** Runs only while one of these media queries matches. */
  queries: readonly string[]
  /** Progress from 0 to 1 at the current scroll position. */
  read: () => number
  draw: (progress: number) => void
  /** Called with the index of the matching query, before the first draw and after a resize. */
  measure: (query: number) => void
  /** Easing time in milliseconds. */
  glide: number
}

/**
 * Follows the page's own scroll, eased so a mouse wheel feels as smooth as a trackpad. The easing is
 * time-based, so it runs at the same speed on 60 Hz and 120 Hz screens. All arguments must be stable.
 */
export function useScrollProgress({ queries, read, draw, measure, glide }: ScrollProgress) {
  useEffect(() => {
    const lists = queries.map((query) => matchMedia(query))
    const matching = () => lists.findIndex((list) => list.matches)
    let frame = 0
    let last = 0
    let goal = 0
    let progress = 0
    let live = true

    const tick = (now: number) => {
      const elapsed = last ? Math.min(50, now - last) : 16
      last = now
      progress += (goal - progress) * (1 - Math.exp(-elapsed / glide))
      const done = Math.abs(goal - progress) < 0.0002
      if (done) progress = goal
      draw(progress)
      frame = done ? 0 : requestAnimationFrame(tick)
    }

    const moved = () => {
      if (matching() < 0) return
      goal = read()
      if (!frame && goal !== progress) {
        last = 0
        frame = requestAnimationFrame(tick)
      }
    }

    // Phones resize whenever the address bar slides away, so keep gliding instead of jumping.
    const resized = () => {
      const query = matching()
      if (query < 0) return
      measure(query)
      draw(progress)
      moved()
    }

    // Go straight to the right picture, without gliding there.
    const settle = () => {
      cancelAnimationFrame(frame)
      frame = 0
      const query = matching()
      if (query < 0 || !live) return
      measure(query)
      progress = goal = read()
      draw(progress)
    }

    settle()
    // Text wraps differently once the web fonts arrive.
    document.fonts?.ready.then(settle)
    lists.forEach((list) => list.addEventListener("change", settle))
    window.addEventListener("scroll", moved, { passive: true })
    window.addEventListener("resize", resized)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      lists.forEach((list) => list.removeEventListener("change", settle))
      window.removeEventListener("scroll", moved)
      window.removeEventListener("resize", resized)
    }
  }, [queries, read, draw, measure, glide])
}

const SCENE_QUERIES = [WIDE_QUERY, STACKED_QUERY]

/**
 * Drives a pinned scene. `draw` gets progress from 0 to 1 while the tall track passes behind its
 * sticky stage, which is the track's first child.
 */
export function useScrollScene(
  track: RefObject<HTMLElement | null>,
  draw: (progress: number) => void,
  { glide, measure }: { glide: number; measure: (layout: SceneLayout) => void },
) {
  const read = useCallback(() => {
    const node = track.current
    const stage = node?.firstElementChild as HTMLElement | null | undefined
    if (!node || !stage) return 0
    const room = node.offsetHeight - stage.offsetHeight
    return room > 0 ? Math.min(1, Math.max(0, -node.getBoundingClientRect().top / room)) : 0
  }, [track])
  const measureLayout = useCallback((query: number) => measure(query === 0 ? "wide" : "stacked"), [measure])

  useScrollProgress({ queries: SCENE_QUERIES, read, draw, measure: measureLayout, glide })
}
