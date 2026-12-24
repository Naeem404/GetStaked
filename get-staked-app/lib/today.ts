import { dayKey } from "./days"
import { isFinished, notStarted, type Pool } from "./pools"
import { supabase } from "./supabase"

export type HabitStatus = "todo" | "approved" | "waiting" | "retake" | "soon"

export interface Habit {
  pool: Pool
  status: HabitStatus
  /** Today's approved photo. */
  photo?: string
}

export interface Reward {
  poolId: string
  name: string
  prize: number
  coin: string | null
  /** The payment on Solana, once it's been sent. */
  paid: string | null
}

export interface Today {
  day: string
  habits: Habit[]
  /** Approved photos on each day that has any. */
  counts: Record<string, number>
  /** Days with a photo a person hasn't decided on yet. */
  waitingDays: Set<string>
  streak: number
  best: number
  /** Every day with an approved photo, ever. */
  proven: number
  firstDay: string
  rewards: Reward[]
}

const BUCKET = "proof-images"
const LINK_SECONDS = 60 * 60
// As many days as the database sends at once: nearly three years.
const DAYS_LOADED = 1000

/** Photos are private, so opening one needs a link that runs out. */
async function openPhotos(imageUrls: string[]) {
  const found = new Map<string, string>()
  if (!imageUrls.length) return found
  // proofs.image_url is the path in the bucket. Older rows hold the whole public link.
  const paths = imageUrls.map((url) => decodeURIComponent((url.split(`/${BUCKET}/`)[1] ?? url).split("?")[0]))
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS)
  if (error) console.warn("Could not open the photos:", error.message)
  imageUrls.forEach((url, i) => {
    const link = data?.[i]?.signedUrl
    if (link) found.set(url, link)
  })
  return found
}

export async function loadToday(userId: string, signedUpAt: string): Promise<Today> {
  const day = dayKey()
  const [members, lit, streak, proofs] = await Promise.all([
    supabase
      .from("pool_members")
      .select("*, pools (*)")
      .eq("user_id", userId)
      .in("status", ["active", "completed"])
      .order("joined_at", { ascending: true }),
    supabase
      .from("daily_habits")
      .select("habit_date, proofs_count", { count: "exact" })
      .eq("user_id", userId)
      .gt("proofs_count", 0)
      .order("habit_date", { ascending: false })
      .limit(DAYS_LOADED),
    supabase.rpc("calculate_global_streak", { p_user_id: userId }),
    supabase
      .from("proofs")
      .select("pool_id, status, image_url, proof_date")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(60),
  ])
  const problem = members.error ?? lit.error ?? streak.error ?? proofs.error
  if (problem) throw problem

  const today = proofs.data!.filter((proof) => proof.proof_date === day)
  const photos = await openPhotos(
    today.filter((proof) => proof.status === "approved").map((proof) => proof.image_url),
  )

  const habits = members.data!.flatMap(({ pools: pool, joined_at, status: membership }): Habit[] => {
    if (!pool || membership !== "active" || isFinished(pool, joined_at)) return []
    if (pool.status !== "active" && pool.status !== "waiting") return []
    if (notStarted(pool)) return [{ pool, status: "soon" }]
    const mine = today.filter((proof) => proof.pool_id === pool.id)
    const approved = mine.find((proof) => proof.status === "approved")
    const latest = mine[0]?.status
    return [
      {
        pool,
        status: approved ? "approved" : !latest ? "todo" : latest === "rejected" ? "retake" : "waiting",
        photo: approved && photos.get(approved.image_url),
      },
    ]
  })

  const counts: Record<string, number> = {}
  for (const row of lit.data!) counts[row.habit_date] = row.proofs_count ?? 0
  const oldest = lit.data!.at(-1)?.habit_date
  const joined = dayKey(new Date(signedUpAt))

  return {
    day,
    habits,
    counts,
    waitingDays: new Set(
      proofs.data!.flatMap((proof) => (proof.status === "pending" && proof.proof_date ? proof.proof_date : [])),
    ),
    streak: streak.data?.[0]?.current_streak ?? 0,
    best: streak.data?.[0]?.best_streak ?? 0,
    proven: lit.count ?? lit.data!.length,
    firstDay: oldest && oldest < joined ? oldest : joined,
    // Only sponsors' prizes. What the old staking pools "paid" was pretend.
    rewards: members.data!.flatMap(({ pools: pool, status, winnings, payout_tx_signature }) =>
      pool?.sponsor_id && status === "completed" && winnings
        ? {
            poolId: pool.id,
            name: pool.name,
            prize: Number(winnings),
            coin: pool.prize_coin ?? null,
            paid: payout_tx_signature ?? null,
          }
        : [],
    ),
  }
}
