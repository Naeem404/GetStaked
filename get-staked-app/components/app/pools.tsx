"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import { useLoad } from "@/hooks/use-load"
import { useAuth } from "@/lib/auth-context"
import { CATEGORIES, habitLine, habitPicture } from "@/lib/habits"
import { joinPool, joinProblem, loadPools, type ListedPool } from "@/lib/pools"
import { LoadingOr, LogInFirst, Shell } from "./shell"
import styles from "./app.module.css"

type Category = "all" | (typeof CATEGORIES)[number]["key"]

export function Pools() {
  const { user, loading } = useAuth()
  const me = user?.id
  const { data, failed, reload } = useLoad(
    useCallback(() => loadPools(me!), [me]),
    !!me,
  )

  if (!loading && !me) {
    return (
      <Shell>
        <LogInFirst
          title="Pick a pool. Show up."
          text="Log in to see what’s open. Joining is free, and missing a day costs you nothing."
          next="/pools"
        />
      </Shell>
    )
  }

  return (
    <Shell>
      <section className={styles.section}>
        <div className={styles.inner}>
          <h1 className={styles.title}>Pools</h1>
          <p className={styles.lead}>Free to join. Miss a day and you lose nothing.</p>
          {data ? <List pools={data} me={me!} /> : <LoadingOr failed={failed} what="the pools" onRetry={reload} />}
        </div>
      </section>
    </Shell>
  )
}

function List({ pools, me }: { pools: ListedPool[]; me: string }) {
  const [category, setCategory] = useState<Category>("all")
  const [search, setSearch] = useState("")
  const words = search.trim().toLowerCase()
  // Only the kinds there are, so no choice leads to an empty page.
  const kinds = CATEGORIES.filter(({ key }) => pools.some((pool) => pool.category === key))
  const shown = pools.filter(
    (pool) => (category === "all" || pool.category === category) && pool.name.toLowerCase().includes(words),
  )

  return (
    <>
      {pools.length > 0 && (
        <div className={styles.filters}>
          <label className={styles.search}>
            <span>Search</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <fieldset className={styles.kinds}>
            <legend className={styles.hidden}>Kind of pool</legend>
            {[{ key: "all" as const, name: "All" }, ...kinds].map(({ key, name }) => (
              <label key={key}>
                <input type="radio" name="kind" checked={category === key} onChange={() => setCategory(key)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
        </div>
      )}
      <p role="status" className={shown.length ? styles.hidden : styles.lead}>
        {!pools.length
          ? "There’s nothing open to join right now."
          : !shown.length
            ? "No pools match that. Try another word or kind."
            : `${shown.length} ${shown.length === 1 ? "pool" : "pools"}`}
      </p>
      <ul className={styles.cards}>
        {shown.map((pool) => (
          <li key={pool.id}>
            <Card pool={pool} me={me} />
          </li>
        ))}
      </ul>
      <p className={styles.note}>Private pools with friends, and pools with a prize, are in the Get Staked app.</p>
    </>
  )
}

function Card({ pool, me }: { pool: ListedPool; me: string }) {
  const [state, setState] = useState<"idle" | "joining" | "joined">("idle")
  const [error, setError] = useState("")
  const Picture = habitPicture(pool)
  const settled = pool.finished ? "Finished" : pool.joined || state === "joined" ? "Joined" : ""

  const join = async () => {
    setState("joining")
    setError("")
    try {
      await joinPool(pool.id, me)
      setState("joined")
    } catch (err) {
      setState("idle")
      setError(joinProblem(err))
    }
  }

  return (
    <article className={styles.card}>
      <div className={styles.picture}>
        <Picture label={null} />
      </div>
      <div className={styles.cardText}>
        <div className={styles.cardHead}>
          <h2 className={styles.cardName}>
            <Link href={`/pool/${pool.id}`} className={styles.cover}>
              {pool.name}
            </Link>
          </h2>
          <span>{pool.duration_days} days</span>
        </div>
        <p className={styles.cardLine}>{habitLine(pool)}</p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <div className={styles.cardFoot}>
          {settled ? (
            <p role="status" className={styles.settled}>
              {settled}
            </p>
          ) : (
            <button
              type="button"
              className={`${styles.button} ${styles.small}`}
              aria-label={`Join ${pool.name}`}
              disabled={state === "joining"}
              onClick={join}
            >
              {state === "joining" ? "Joining…" : "Join"}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
