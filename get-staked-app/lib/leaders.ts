import { supabase } from "./supabase"

export interface Leader {
  id: string
  name: string
  avatar: string | null
  /** Their longest streak ever. */
  best: number
  photos: number
  /** People with the same streak share a place. */
  place: number
}

const LOADED = 200
const SHOWN = 50

/**
 * Ranked by longest streak, because the current one saved on a profile only updates when that
 * player comes back: somebody who quit would keep their place for good.
 */
export async function loadLeaders(me: string | undefined): Promise<{ leaders: Leader[]; mine: Leader | null }> {
  const { data, error } = await supabase.rpc("get_global_leaderboard", { p_limit: LOADED })
  if (error) throw error
  const sorted = data
    .filter((row) => row.best_streak > 0)
    .sort((a, b) => b.best_streak - a.best_streak || b.total_proofs_submitted - a.total_proofs_submitted)
  const all = sorted.map((row): Leader => ({
    id: row.user_id,
    name: row.display_name || row.username || "Player",
    avatar: row.avatar_url,
    best: row.best_streak,
    photos: row.total_proofs_submitted,
    place: sorted.findIndex((one) => one.best_streak === row.best_streak) + 1,
  }))
  return { leaders: all.slice(0, SHOWN), mine: all.find((one) => one.id === me) ?? null }
}
