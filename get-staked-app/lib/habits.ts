import type { ComponentType } from "react"
import { BookDrawing } from "@/components/landing/drawings/book"
import type { DrawingProps } from "@/components/landing/drawings/drawing"
import { BenchDrawing, ShowerDrawing, SketchDrawing, WaterDrawing } from "@/components/landing/drawings/habit-pictures"
import { LaptopDrawing } from "@/components/landing/drawings/laptop"
import { ShoeDrawing } from "@/components/landing/drawings/shoe"
import type { Tables } from "./database.types"

// The mobile app has the same list. Private pools say which drawing they use in `habit`, and public
// ones are matched by name. A sponsor's pool has a first day and wording of its own.
type Named = Pick<Tables<"pools">, "name"> & { habit?: string | null; first_day?: string | null }
type Pool = Named & Pick<Tables<"pools">, "category" | "frequency">
type Picture = ComponentType<DrawingProps>

const DRAWN: { key: string; name: string; Picture: Picture; line: string; hint: string }[] = [
  {
    key: "gym",
    name: "Gym Warrior",
    Picture: BenchDrawing,
    line: "Five times a week",
    hint: "You at the gym, or the equipment",
  },
  { key: "read", name: "Read 30 Pages", Picture: BookDrawing, line: "30 pages every day", hint: "The page you’re on" },
  {
    key: "run",
    name: "Morning Run Club",
    Picture: ShoeDrawing,
    line: "2 miles before 9am",
    hint: "You on your run, or your running app",
  },
  {
    key: "sketch",
    name: "Daily Sketch Club",
    Picture: SketchDrawing,
    line: "Draw something new",
    hint: "Today’s sketch, with the date on it",
  },
  {
    key: "water",
    name: "Hydration Heroes",
    Picture: WaterDrawing,
    line: "8 glasses a day",
    hint: "Your water bottle or glass",
  },
  {
    key: "shower",
    name: "Cold Shower Warriors",
    Picture: ShowerDrawing,
    line: "2 minutes, every morning",
    hint: "The shower, not you",
  },
]

export const CATEGORIES = [
  { key: "fitness", name: "Fitness" },
  { key: "health", name: "Health" },
  { key: "education", name: "Education" },
  { key: "wellness", name: "Wellness" },
  { key: "productivity", name: "Productivity" },
  { key: "creative", name: "Creative" },
] as const

const BY_CATEGORY: Record<string, Picture> = {
  fitness: BenchDrawing,
  health: WaterDrawing,
  education: BookDrawing,
  wellness: ShowerDrawing,
  productivity: LaptopDrawing,
  creative: SketchDrawing,
}

const OFTEN = { daily: "Every day", "5x_week": "Five times a week", "3x_week": "Three times a week" }

const drawn = (pool: Named) =>
  pool.first_day
    ? undefined
    : DRAWN.find((habit) => (pool.habit ? habit.key === pool.habit : habit.name === pool.name))

/** Where a pool comes in a list: the ones with their own drawing first. */
export function drawnRank(name: string) {
  const at = DRAWN.findIndex((habit) => habit.name === name)
  return at < 0 ? DRAWN.length : at
}

export function habitPicture(pool: Pool): Picture {
  if (pool.first_day && pool.category === "fitness") return ShoeDrawing
  return drawn(pool)?.Picture ?? BY_CATEGORY[pool.category ?? ""] ?? BenchDrawing
}

export const habitLine = (pool: Pool) => drawn(pool)?.line ?? OFTEN[pool.frequency ?? "daily"]

/** What the photo should show. */
export const habitHint = (pool: Named & Pick<Tables<"pools">, "proof_description">) =>
  drawn(pool)?.hint ?? pool.proof_description
