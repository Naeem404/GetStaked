"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import { useLoad } from "@/hooks/use-load"
import { useAuth } from "@/lib/auth-context"
import { addDays, dayKey, dayName, daysBetween } from "@/lib/days"
import { habitHint, habitLine, habitPicture } from "@/lib/habits"
import { money } from "@/lib/money"
import {
  acceptInvite,
  isFull,
  isOver,
  joiningClosed,
  joinPool,
  joinProblem,
  loadPool,
  notStarted,
  setSharePhotos,
  type PoolDetail,
} from "@/lib/pools"
import { Avatar } from "./avatar"
import { LoadingOr, LogInFirst, Shell } from "./shell"
import styles from "./app.module.css"

export function PoolPage({ id }: { id: string }) {
  const { user, loading } = useAuth()
  const me = user?.id
  const { data, failed, reload } = useLoad(
    useCallback(async () => ({ detail: await loadPool(id, me!) }), [id, me]),
    !!me,
  )

  if (!loading && !me) {
    return (
      <Shell>
        <LogInFirst
          title="You’re invited."
          text="Log in to see this pool. Joining is free, and missing a day costs you nothing."
          next={`/pool/${id}`}
        />
      </Shell>
    )
  }

  return (
    <Shell>
      <section className={styles.section}>
        <div className={styles.inner}>
          {!data ? (
            <LoadingOr failed={failed} what="this pool" onRetry={reload} />
          ) : data.detail ? (
            <Detail detail={data.detail} me={me!} reload={reload} />
          ) : (
            <>
              <h1 className={styles.title}>We can’t find this pool.</h1>
              <p className={styles.lead}>It may be private, or the link may be missing a few letters.</p>
              <div className={styles.buttons}>
                <Link href="/pools" className={styles.button}>
                  See the open pools
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </Shell>
  )
}

function Detail({ detail, me, reload }: { detail: PoolDetail; me: string; reload: () => Promise<void> }) {
  const { pool, mine, players, invite, start } = detail
  const [joined, setJoined] = useState(!!mine)
  const [joining, setJoining] = useState(false)
  const [share, setShare] = useState(!!mine?.share_photos)
  const [error, setError] = useState("")
  const Picture = habitPicture(pool)

  const day = dayKey()
  const soon = notStarted(pool)
  const over = isOver(pool)
  const finished = joined && !!mine && daysBetween(start, day) >= pool.duration_days
  const yours = !!pool.first_day && pool.sponsor_id === me
  const full = isFull(pool) && !invite

  const join = async () => {
    setJoining(true)
    setError("")
    try {
      await (invite ? acceptInvite(invite, me) : joinPool(pool.id, me))
      setJoined(true)
      if (share) {
        await setSharePhotos(pool.id, true).catch(() => {
          setShare(false)
          setError("You’re in, but we couldn’t save your photo choice. Try the switch again.")
        })
      }
      await reload()
    } catch (err) {
      setError(joinProblem(err))
    } finally {
      setJoining(false)
    }
  }

  const changeShare = async (on: boolean) => {
    setShare(on)
    if (!joined) return
    setError("")
    try {
      await setSharePhotos(pool.id, on)
    } catch {
      setShare(!on)
      setError("We couldn’t save that. Try again.")
    }
  }

  const says = yours
    ? "This one is yours. See how it’s going in the Get Staked app."
    : finished
      ? `You took ${detail.proven.size === 1 ? "1 photo" : `${detail.proven.size} photos`} in ${pool.duration_days} days.`
      : over
        ? "This pool has ended."
        : joined
          ? soon
            ? `You’re in. Day 1 is ${dayName(pool.first_day!)}.`
            : detail.proven.has(day)
              ? "You’re in, and today’s photo is approved."
              : "You’re in. Take today’s photo in the Get Staked app."
          : full
            ? "This pool is full."
            : joiningClosed(pool)
              ? "Joining has closed."
              : ""

  return (
    <>
      <Link href="/pools" className={styles.back}>
        All pools
      </Link>
      <div className={styles.split}>
        <div className={styles.film}>
          <div className={styles.frame}>
            <Picture label={null} />
          </div>
          {mine && !soon && <Squares detail={detail} today={day} />}
        </div>

        <div className={styles.poolText}>
          <h1 className={styles.title}>{pool.name}</h1>
          <p className={styles.lead}>
            {habitLine(pool)}, {pool.duration_days} days
          </p>
          <dl className={styles.facts}>
            {habitHint(pool) && (
              <div>
                <dt>What counts</dt>
                <dd>{habitHint(pool)}</dd>
              </div>
            )}
            {soon && (
              <div>
                <dt>Starts</dt>
                <dd>{dayName(pool.first_day!)}</dd>
              </div>
            )}
            <div>
              <dt>You pay</dt>
              <dd>Nothing</dd>
            </div>
            {!pool.is_private && (
              <div>
                <dt>Reward</dt>
                <dd>
                  {pool.prize
                    ? `${money(pool.prize, pool.prize_coin)}, paid by the sponsor`
                    : pool.sponsor_id
                      ? "A fixed amount in SOL, paid by the sponsor"
                      : "None yet. This pool has no sponsor"}
                </dd>
              </div>
            )}
            <div>
              <dt>If you miss a day</dt>
              <dd>{pool.first_day ? "You lose no money, but you can’t win the prize" : "You lose no money"}</dd>
            </div>
          </dl>
          {!!pool.sponsor_id && pool.ask_photos !== false && !yours && !over && (
            <label className={styles.switch}>
              <span>
                <strong>Let the sponsor use my photos</strong>
                <span>Off unless you turn it on</span>
              </span>
              <input type="checkbox" role="switch" checked={share} onChange={(event) => changeShare(event.target.checked)} />
            </label>
          )}
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <div role="status">{says && <p className={styles.status}>{says}</p>}</div>
          {!says && (
            <button type="button" className={styles.button} disabled={joining} onClick={join}>
              {joining ? "Joining…" : "Join for free"}
            </button>
          )}
        </div>
      </div>

      {players.length > 0 && (
        <div className={styles.players}>
          <h2 className={styles.subtitle}>Who’s ahead</h2>
          <ol className={styles.rows}>
            {players.map((player) => (
              <li key={player.id} data-you={player.id === me || undefined}>
                <Avatar name={player.name} picture={player.avatar} />
                <div className={styles.rowText}>
                  <strong>{player.id === me ? "You" : player.name}</strong>
                </div>
                <span>{player.photos === 1 ? "1 photo" : `${player.photos} photos`}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  )
}

/** Your days in this pool. */
function Squares({ detail: { pool, start, proven }, today }: { detail: PoolDetail; today: string }) {
  const number = Math.min(pool.duration_days, daysBetween(start, today) + 1)
  return (
    <div className={styles.mine}>
      <p>
        <strong>
          Day {number} of {pool.duration_days}
        </strong>
        <span>{proven.size === 1 ? "1 photo" : `${proven.size} photos`}</span>
      </p>
      <div aria-hidden="true" className={styles.squares}>
        {Array.from({ length: pool.duration_days }, (_, i) => {
          const date = addDays(start, i)
          return <i key={date} data-kind={proven.has(date) ? "lit" : date === today ? "open" : date > today ? "blank" : "dark"} />
        })}
      </div>
    </div>
  )
}
