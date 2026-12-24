import type { Tables } from "./database.types"
import { addDays, dayKey, daysBetween } from "./days"
import { drawnRank } from "./habits"
import { supabase } from "./supabase"

export type Pool = Tables<"pools">

export interface PoolInvite {
  id: string
  from: string
  pool: Pool
}

export interface PoolList {
  /** Pools you can join, then the ones you're in. */
  pools: (Pool & { joined: boolean; finished: boolean })[]
  invites: PoolInvite[]
}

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
/** Sponsored pools only take people until a set time. */
export const joiningClosed = (pool: Pool) => !!pool.joins_close_at && new Date(pool.joins_close_at) <= new Date()

/** Your days in a pool have run out. Public pools count from the day you joined. */
export function isFinished(pool: Pool, joinedAt: string | null | undefined) {
  if (pool.is_private || pool.first_day) return isOver(pool)
  return !!joinedAt && daysBetween(dayKey(new Date(joinedAt)), dayKey()) >= pool.duration_days
}

export async function loadPools(me: string): Promise<PoolList> {
  const [pools, mine, invited] = await Promise.all([
    supabase.from("pools").select("*").in("status", SHOWN).order("created_at", { ascending: true }),
    supabase.from("pool_members").select("pool_id, joined_at").eq("user_id", me),
    supabase
      .from("pool_invites")
      .select("id, pool_id, invited_by")
      .eq("invited_user_id", me)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  ])
  if (pools.error) throw pools.error
  if (mine.error) throw mine.error
  if (invited.error) console.warn("Could not load invites:", invited.error.message)

  const joined = new Map(mine.data.map((row) => [row.pool_id, row.joined_at]))
  // Yours stay for a week after the last day, so everyone can see how they did.
  const weekAgo = Date.now() - 7 * 86_400_000
  const open = pools.data.filter(
    (pool) => !isOver(pool) || (joined.has(pool.id) && Date.parse(pool.ends_at ?? "") > weekAgo),
  )
  const waiting = (invited.data ?? []).filter((invite) => !joined.has(invite.pool_id))
  const { data: senders } = waiting.length
    ? await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", [...new Set(waiting.map((invite) => invite.invited_by))])
    : { data: [] }

  return {
    pools: open
      .filter((pool) => joined.has(pool.id) || (!pool.is_private && !isFull(pool) && !joiningClosed(pool)))
      .map((pool) => ({
        ...pool,
        joined: joined.has(pool.id),
        finished: isFinished(pool, joined.get(pool.id)),
      }))
      .sort((a, b) => +a.joined - +b.joined || drawnRank(a.name) - drawnRank(b.name)),
    invites: waiting.flatMap((invite) => {
      const pool = open.find((one) => one.id === invite.pool_id)
      const sender = senders?.find((one) => one.id === invite.invited_by)
      const from = sender?.display_name?.trim().split(/\s+/)[0] || "A friend"
      return pool ? [{ id: invite.id, from, pool }] : []
    }),
  }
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
  invite: string | null
}

const PLAYERS_SHOWN = 10

export async function loadPool(poolId: string, me: string): Promise<PoolDetail | null> {
  const [pool, mine, players, proofs, invite] = await Promise.all([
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
    supabase
      .from("pool_invites")
      .select("id")
      .eq("pool_id", poolId)
      .eq("invited_user_id", me)
      .eq("status", "pending")
      .limit(1),
  ])
  // A link with letters missing isn't a pool, rather than a pool that won't load.
  if (pool.error?.code === "22P02") return null
  const problem = pool.error ?? mine.error ?? players.error ?? proofs.error
  if (problem) throw problem
  if (!pool.data) return null

  // Everyone in a private or sponsored pool starts together. Others start the day you join.
  const from = pool.data.is_private ? pool.data.starts_at : mine.data?.joined_at
  return {
    pool: pool.data,
    mine: mine.data,
    start: pool.data.first_day ?? dayKey(from ? new Date(from) : undefined),
    proven: new Set(proofs.data!.flatMap((proof) => proof.proof_date ?? [])),
    players: players.data!.map((row) => ({
      id: row.user_id,
      name: row.profiles?.display_name || "Player",
      avatar: row.profiles?.avatar_url ?? null,
      photos: row.days_completed ?? 0,
    })),
    invite: invite.data?.[0]?.id ?? null,
  }
}

/** Joining is free. The database counts the players and checks there's room. */
export async function joinPool(poolId: string, me: string) {
  const { error } = await supabase.from("pool_members").insert({ pool_id: poolId, user_id: me, status: "active" })
  // Already in it, for example from the app.
  if (error && error.code !== "23505") throw error
}

export async function acceptInvite(inviteId: string, me: string) {
  const { error } = await supabase.rpc("accept_pool_invite", { p_invite_id: inviteId, p_user_id: me })
  if (error) throw error
}

export async function declineInvite(inviteId: string) {
  const { error } = await supabase
    .from("pool_invites")
    .update({ status: "declined", responded_at: new Date().toISOString() })
    .eq("id", inviteId)
  if (error) throw error
}

export function joinProblem(err: unknown): string {
  const hint = (err as { hint?: string } | null)?.hint
  if (hint === "pool_full") return "This pool just filled up."
  if (hint === "pool_closed") return "This pool has closed."
  if (hint === "own_pool") return "You’re the sponsor of this one."
  return "We can’t join you right now. Check your connection and try again."
}

export async function setSharePhotos(poolId: string, on: boolean) {
  const { error } = await supabase.rpc("set_share_photos", { p_pool_id: poolId, p_on: on })
  if (error) throw error
}
