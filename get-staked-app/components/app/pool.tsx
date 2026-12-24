"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import { useLoad } from "@/hooks/use-load"
import { useAuth } from "@/lib/auth-context"
import { addDays, dayKey, daysBetween } from "@/lib/days"
import { habitHint, habitLine, habitPicture } from "@/lib/habits"
import { isFull, isOver, joinPool, joinProblem, loadPool, onlyInApp, type PoolDetail } from "@/lib/pools"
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
          text="Open this pool in the Get Staked app, or log in to see it here. Joining is free, and missing a day costs you nothing."
          next={`/pool/${id}`}
        >
          <OpenApp id={id} />
        </LogInFirst>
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
  const { pool, mine, players, start } = detail
  const [joined, setJoined] = useState(!!mine)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState("")
  const Picture = habitPicture(pool)

  if (onlyInApp(pool)) {
    return (
      <>
        <h1 className={styles.title}>{pool.name}</h1>
        <p className={styles.lead}>
          {pool.sponsor_id ? "This pool has a prize, so it’s" : "This pool is private, so it’s"} only in the Get
          Staked app. Open it on your phone to {mine ? "see how you’re doing" : "join"}.
        </p>
        <div className={styles.buttons}>
          <OpenApp id={pool.id} />
          <Link href="/pools" className={`${styles.button} ${styles.quiet}`}>
            See the open pools
          </Link>
        </div>
      </>
    )
  }

  const day = dayKey()
  const finished = joined && !!mine && daysBetween(start, day) >= pool.duration_days

  const join = async () => {
    setJoining(true)
    setError("")
    try {
      await joinPool(pool.id, me)
      setJoined(true)
      await reload()
    } catch (err) {
      setError(joinProblem(err))
    } finally {
      setJoining(false)
    }
  }

  const says = finished
    ? `You took ${detail.proven.size === 1 ? "1 photo" : `${detail.proven.size} photos`} in ${pool.duration_days} days.`
    : isOver(pool)
      ? "This pool has ended."
      : joined
        ? detail.proven.has(day)
          ? "You’re in, and today’s photo is approved."
          : "You’re in. Take today’s photo in the Get Staked app."
        : isFull(pool)
          ? "This pool is full."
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
          {mine && <Squares detail={detail} today={day} />}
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
            <div>
              <dt>You pay</dt>
              <dd>Nothing</dd>
            </div>
            <div>
              <dt>Reward</dt>
              <dd>None. This pool has no sponsor</dd>
            </div>
            <div>
              <dt>If you miss a day</dt>
              <dd>You lose no money</dd>
            </div>
          </dl>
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

/** The stylesheet only shows this on phones: it does nothing on a computer. */
const OpenApp = ({ id }: { id: string }) => (
  <a href={`getstaked://pool/${id}`} className={`${styles.button} ${styles.openApp}`}>
    Open the app
  </a>
)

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
