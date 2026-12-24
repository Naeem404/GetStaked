import type { ReactNode } from "react"

export interface DrawingProps {
  /** Pass null when the drawing repeats something the text already says. */
  label?: string | null
}

/** Shared frame for the landing page drawings: fills its box and crops like a photo. */
export function Drawing({
  viewBox,
  fit = "xMidYMid slice",
  label,
  children,
}: DrawingProps & { viewBox: string; fit?: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio={fit}
      style={{ display: "block", width: "100%", height: "100%" }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {children}
    </svg>
  )
}
