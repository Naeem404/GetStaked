import type { Tables } from "./database.types"
import { addDays, dayKey, daysBetween } from "./days"
import { drawnRank } from "./habits"
import { supabase } from "./supabase"

export type Pool = Tables<"pools">

/** A pool you can join, or one you're in. */
export type ListedPool = Pool & { joined: boolean; finished: boolean }

const SHOWN = ["waiting", "active", "settling", "completed"] as const

export const isFull = (pool: Pool) => (pool.current_players ?? 0) >= pool.max_players
/** After the last day, for the pools everyone starts together: private and sponsored ones. */
export const isOver = (pool: Pool) =>
  pool.first_day
    ? dayKey() >= addDays(pool.first_day, pool.duration_days)
    : pool.status === "completed" ||
      pool.status === "settling" ||
      (!!pool.is_private && !!pool.ends_at && new Date(pool.ends_at) <= new Date())
/** A sponsored pool people can join, but not take photos for yet. */
export const notStarted = (pool: Pool) => !!pool.first_day && dayKey() < pool.first_day
/** Private and sponsored pools are only in the phone app. */
export const onlyInApp = (pool: Pool) => !!pool.is_private || !!pool.sponsor_id

/** Your days in a pool have run out. Public pools count from the day you joined. */
export function isFinished(pool: Pool, joinedAt: string | null | undefined) {
  if (pool.is_private || pool.first_day) return isOver(pool)
  return !!joinedAt && daysBetween(dayKey(new Date(joinedAt)), dayKey()) >= pool.duration_days
}

export async function loadPools(me: string): Promise<ListedPool[]> {
  const [pools, mine] = await Promise.all([
    supabase.from("pools").select("*").in("status", SHOWN).order("created_at", { ascending: true }),
    supabase.from("pool_members").select("pool_id, joined_at").eq("user_id", me),
  ])
  if (pools.error) throw pools.error
  if (mine.error) throw mine.error

  const joined = new Map(mine.data.map((row) => [row.pool_id, row.joined_at]))
  // Yours stay for a week after the last day, so everyone can see how they did.
  const weekAgo = Date.now() - 7 * 86_400_000
  return pools.data
    .filter((pool) => !onlyInApp(pool))
    .filter((pool) =>
      joined.has(pool.id)
        ? !isOver(pool) || Date.parse(pool.ends_at ?? "") > weekAgo
        : !isOver(pool) && !isFull(pool),
    )
    .map((pool) => ({
      ...pool,
      joined: joined.has(pool.id),
      finished: isFinished(pool, joined.get(pool.id)),
    }))
    .sort((a, b) => +a.joined - +b.joined || drawnRank(a.name) - drawnRank(b.name))
}

export interface PoolPlayer {
  id: string
  name: string
  avatar: string | null
  photos: number
}

export interface PoolDetail {
  pool: Pool
  mine: Tables<"pool_members"> | null
  /** Your first day in it. */
  start: string
  /** Days with an approved photo of yours. */
  proven: Set<string>
  /** Most photos first. */
  players: PoolPlayer[]
}

const PLAYERS_SHOWN = 10

export async function loadPool(poolId: string, me: string): Promise<PoolDetail | null> {
  const [pool, mine, players, proofs] = await Promise.all([
    supabase.from("pools").select("*").eq("id", poolId).maybeSingle(),
    supabase.from("pool_members").select("*").eq("pool_id", poolId).eq("user_id", me).maybeSingle(),
    supabase
      .from("pool_members")
      .select("user_id, days_completed, profiles (display_name, avatar_url)")
      .eq("pool_id", poolId)
      .in("status", ["active", "completed", "failed"])
      .order("days_completed", { ascending: false, nullsFirst: false })
      .order("joined_at", { ascending: true })
      .limit(PLAYERS_SHOWN),
    supabase
      .from("proofs")
      .select("proof_date")
      .eq("pool_id", poolId)
      .eq("user_id", me)
      .eq("status", "approved"),
  ])
  // A link with letters missing isn't a pool, rather than a pool that won't load.
  if (pool.error?.code === "22P02") return null
  const problem = pool.error ?? mine.error ?? players.error ?? proofs.error
  if (problem) throw problem
  if (!pool.data) return null

  return {
    pool: pool.data,
    mine: mine.data,
    start: dayKey(mine.data?.joined_at ? new Date(mine.data.joined_at) : undefined),
    proven: new Set(proofs.data!.flatMap((proof) => proof.proof_date ?? [])),
    players: players.data!.map((row) => ({
      id: row.user_id,
      name: row.profiles?.display_name || "Player",
      avatar: row.profiles?.avatar_url ?? null,
      photos: row.days_completed ?? 0,
    })),
  }
}

/** Joining is free. The database counts the players and checks there's room. */
export async function joinPool(poolId: string, me: string) {
  const { error } = await supabase.from("pool_members").insert({ pool_id: poolId, user_id: me, status: "active" })
  // Already in it, for example from the app.
  if (error && error.code !== "23505") throw error
}

export function joinProblem(err: unknown): string {
  const hint = (err as { hint?: string } | null)?.hint
  if (hint === "pool_full") return "This pool just filled up."
  if (hint === "pool_closed") return "This pool has closed."
  return "We can’t join you right now. Check your connection and try again."
}
