import type { Ref } from "react"

/** The red pencil circle around the approved photo. With a ref, it can be drawn on by moving the dash offset. */
export function PencilRing({ ringRef, hidden }: { ringRef?: Ref<SVGPathElement>; hidden?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 520 520"
      preserveAspectRatio="none"
      style={{ position: "absolute", left: "-5%", top: "-5%", width: "110%", height: "110%", maxWidth: "none", overflow: "visible" }}
    >
      <path
        ref={ringRef}
        d="M318 28C150 4 26 100 30 266C34 436 170 502 296 493C440 483 508 360 492 226C478 98 372 20 214 44C196 47 182 52 170 60"
        fill="none"
        stroke="#EE4B55"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...(hidden ? { opacity: 0 } : {})}
        {...(ringRef ? { pathLength: 1, strokeDasharray: "1 2" } : {})}
      />
    </svg>
  )
}
