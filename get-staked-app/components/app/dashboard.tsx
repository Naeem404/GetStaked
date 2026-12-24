"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect } from "react"
import { useLoad } from "@/hooks/use-load"
import { COACH_VOICES, useSpeech } from "@/hooks/use-speech"
import { useAuth } from "@/lib/auth-context"
import { coachLine } from "@/lib/coach-lines"
import { dayName } from "@/lib/days"
import { habitHint, habitPicture } from "@/lib/habits"
import { money, payoutLink } from "@/lib/money"
import { loadToday, type Habit, type HabitStatus, type Reward, type Today } from "@/lib/today"
import { MonthGrid } from "./month-grid"
import { LoadingOr, Shell } from "./shell"
import styles from "./app.module.css"

export function Dashboard() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const id = user?.id
  const signedUpAt = user?.created_at
  const { data, failed, reload } = useLoad(
    useCallback(() => loadToday(id!, signedUpAt!), [id, signedUpAt]),
    !!id,
  )

  useEffect(() => {
    if (!loading && !user) router.replace("/auth")
  }, [loading, user, router])

  // Photos are taken on the phone, so look again whenever someone comes back to this tab.
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === "visible" && id) reload()
    }
    document.addEventListener("visibilitychange", again)
    return () => document.removeEventListener("visibilitychange", again)
  }, [id, reload])

  return (
    <Shell sky>
      {data ? (
        <>
          <Streak today={data} />
          <Habits habits={data.habits} />
          {data.rewards.length > 0 && <Rewards rewards={data.rewards} />}
        </>
      ) : (
        <section className={`${styles.section} ${styles.sky} ${styles.tall}`}>
          <div className={styles.inner}>
            <LoadingOr failed={failed} what="your streak" onRetry={reload} />
          </div>
        </section>
      )}
    </Shell>
  )
}

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`)

function Streak({ today }: { today: Today }) {
  const { profile } = useAuth()
  const { speaking, toggle } = useSpeech()
  const done = !!today.counts[today.day]
  const waiting = today.waitingDays.has(today.day)
  const persona = profile?.coach_persona ?? "hype_beast"
  const line = coachLine(persona, done ? "done" : "todo", today.streak)
  const playing = speaking === "coach"
  const active = today.habits.some((habit) => habit.status !== "soon")

  return (
    <section className={`${styles.section} ${styles.sky} ${styles.streak}`}>
      <div className={`${styles.inner} ${styles.split}`}>
        <div>
          <h1 className={styles.count}>
            <span className={styles.number}>{today.streak}</span> <span className={styles.word}>day streak</span>
          </h1>
          {today.proven > 0 && (
            <p className={styles.proven}>
              {days(today.proven)} proven. Your longest streak is {days(Math.max(today.best, today.streak))}.
            </p>
          )}
          <p className={styles.status}>
            {done
              ? "Today’s square is green."
              : waiting
                ? "Today’s photo is waiting for a friend’s answer."
                : active
                  ? "No photo yet today. Take it in the Get Staked app on your phone."
                  : "Join a pool, and your first photo starts your streak."}
          </p>
          <div className={styles.coach}>
            <p>“{line}”</p>
            <button
              type="button"
              aria-label={playing ? "Stop your coach" : "Hear your coach"}
              onClick={() => toggle("coach", line, COACH_VOICES[persona])}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
                <path d={playing ? "M4 4H16V16H4Z" : "M5 2L17 10L5 18Z"} fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
        <MonthGrid today={today} />
      </div>
    </section>
  )
}

const SAYS: Record<HabitStatus, string> = {
  todo: "Needs a photo",
  approved: "Approved",
  waiting: "Waiting for a friend",
  retake: "Needs a new photo",
  soon: "",
}

function Habits({ habits }: { habits: Habit[] }) {
  if (!habits.length) {
    return (
      <section className={styles.section}>
        <div className={styles.inner}>
          <h2 className={styles.title}>What will you show up for?</h2>
          <p className={styles.lead}>You haven’t joined a pool yet. It’s free, and missing a day costs you nothing.</p>
          <div className={styles.buttons}>
            <Link href="/pools" className={styles.button}>
              Pick a pool
            </Link>
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 className={styles.title}>Today</h2>
          <Link href="/pools" className={`${styles.button} ${styles.quiet}`}>
            Find another pool
          </Link>
        </div>
        <ul className={styles.cards}>
          {habits.map(({ pool, status, photo }) => {
            const Picture = habitPicture(pool)
            return (
              <li key={pool.id}>
                <Link href={`/pool/${pool.id}`} className={styles.card}>
                  <div className={styles.picture}>
                    {photo ? <img src={photo} alt="Your photo today" /> : <Picture label={null} />}
                  </div>
                  <div className={styles.cardText}>
                    <h3 className={styles.cardName}>{pool.name}</h3>
                    <p className={styles.cardLine}>{habitHint(pool)}</p>
                    <p className={styles.mark} data-status={status}>
                      {status === "soon" ? `Starts ${dayName(pool.first_day!)}` : SAYS[status]}
                    </p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function Rewards({ rewards }: { rewards: Reward[] }) {
  return (
    <section className={`${styles.section} ${styles.white}`}>
      <div className={styles.inner}>
        <h2 className={styles.title}>Rewards</h2>
        <p className={styles.lead}>Paid by sponsors, in test coins on Solana’s devnet. They have no real value.</p>
        <ul className={styles.rows}>
          {rewards.map(({ poolId, name, prize, coin, paid }) => (
            <li key={poolId}>
              <div className={styles.rowText}>
                <strong>{name}</strong>
                {paid ? (
                  <a href={payoutLink(paid)} target="_blank" rel="noreferrer">
                    See the payment on Solana
                  </a>
                ) : (
                  <span>On its way. Connect a wallet in the app if you haven’t yet.</span>
                )}
              </div>
              <span className={styles.rowNumber}>{money(prize, coin)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
