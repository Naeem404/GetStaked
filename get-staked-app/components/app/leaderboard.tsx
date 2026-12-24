"use client"

import Link from "next/link"
import { useCallback } from "react"
import { useLoad } from "@/hooks/use-load"
import { useAuth } from "@/lib/auth-context"
import { loadLeaders, type Leader } from "@/lib/leaders"
import { Avatar } from "./avatar"
import { LoadingOr, Shell } from "./shell"
import styles from "./app.module.css"

const photos = (n: number) => (n === 1 ? "1 photo" : `${n} photos`)

export function Leaderboard() {
  const { user, loading } = useAuth()
  const me = user?.id
  const { data, failed, reload } = useLoad(
    useCallback(() => loadLeaders(me), [me]),
    !loading,
  )
  const top = data && data.leaders.length >= 3 ? data.leaders.slice(0, 3) : []
  const rest = data?.leaders.slice(top.length) ?? []

  return (
    <Shell>
      <section className={styles.section}>
        <div className={styles.inner}>
          <h1 className={styles.title}>The longest streaks</h1>
          <p className={styles.lead}>Days in a row with an approved photo. Nobody can buy their way up.</p>
          {!data && <LoadingOr failed={failed} what="the leaderboard" onRetry={reload} />}
          {data && !data.leaders.length && (
            <>
              <p className={styles.lead}>Nobody is on it yet. One photo and it could be you.</p>
              <div className={styles.buttons}>
                <Link href="/pools" className={styles.button}>
                  Pick a pool
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {top.length > 0 && (
        <section aria-label="Top three" className={styles.strip}>
          <ol>
            {top.map((leader) => (
              <li key={leader.id}>
                <div className={styles.winner}>
                  <Avatar name={leader.name} picture={leader.avatar} />
                  <strong>{leader.id === me ? "You" : leader.name}</strong>
                  <span className={styles.winnerDays}>
                    <b>{leader.best}</b> {leader.best === 1 ? "day" : "days"}
                  </span>
                </div>
                <p className={styles.place}>
                  <span>No. {leader.place}</span>
                  <span>{photos(leader.photos)}</span>
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {!!data?.leaders.length && (
        <section className={styles.section}>
          <div className={styles.inner}>
            {data.mine && !data.leaders.some((leader) => leader.id === me) && (
              <>
                <h2 className={styles.subtitle}>You</h2>
                <ol className={styles.rows}>
                  <Row leader={data.mine} you />
                </ol>
              </>
            )}
            {rest.length > 0 && (
              <ol className={styles.rows}>
                {rest.map((leader) => (
                  <Row key={leader.id} leader={leader} you={leader.id === me} />
                ))}
              </ol>
            )}
            {!!me && !data.mine && (
              <p className={styles.note}>You’re not on it yet. Your first approved photo puts you there.</p>
            )}
          </div>
        </section>
      )}
    </Shell>
  )
}

const Row = ({ leader, you }: { leader: Leader; you: boolean }) => (
  <li data-you={you || undefined}>
    <span className={styles.rowPlace}>{leader.place}</span>
    <Avatar name={leader.name} picture={leader.avatar} />
    <div className={styles.rowText}>
      <strong>{you ? "You" : leader.name}</strong>
      <span>{photos(leader.photos)}</span>
    </div>
    <span className={styles.rowNumber}>
      {leader.best} <small>{leader.best === 1 ? "day" : "days"}</small>
    </span>
  </li>
)
