"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import { useLoad } from "@/hooks/use-load"
import { useAuth } from "@/lib/auth-context"
import { CATEGORIES, habitLine, habitPicture } from "@/lib/habits"
import { money } from "@/lib/money"
import {
  acceptInvite,
  declineInvite,
  joinPool,
  joinProblem,
  loadPools,
  type PoolInvite,
  type PoolList,
} from "@/lib/pools"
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

  const sponsored = data?.pools.some((pool) => pool.sponsor_id)
  return (
    <Shell>
      <section className={styles.section}>
        <div className={styles.inner}>
          <h1 className={styles.title}>Pools</h1>
          <p className={styles.lead}>
            {sponsored
              ? "Free to join. A sponsor pays the reward, and you lose nothing if you miss a day."
              : "Free to join. Miss a day and you lose nothing."}
          </p>
          {data ? <List data={data} me={me!} /> : <LoadingOr failed={failed} what="the pools" onRetry={reload} />}
        </div>
      </section>
    </Shell>
  )
}

function List({ data, me }: { data: PoolList; me: string }) {
  const [category, setCategory] = useState<Category>("all")
  const [search, setSearch] = useState("")
  const words = search.trim().toLowerCase()
  // Only the kinds there are, so no choice leads to an empty page.
  const kinds = CATEGORIES.filter(({ key }) => data.pools.some((pool) => pool.category === key))
  const shown = data.pools.filter(
    (pool) => (category === "all" || pool.category === category) && pool.name.toLowerCase().includes(words),
  )

  return (
    <>
      {data.invites.map((invite) => (
        <Invite key={invite.id} invite={invite} me={me} />
      ))}
      {data.pools.length > 0 && (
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
        {!data.pools.length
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
      <p className={styles.note}>Want one just for friends? Start a private pool in the Get Staked app.</p>
    </>
  )
}

function Card({ pool, me }: { pool: PoolList["pools"][number]; me: string }) {
  const [state, setState] = useState<"idle" | "joining" | "joined">("idle")
  const [error, setError] = useState("")
  const Picture = habitPicture(pool)
  const yours = !!pool.first_day && pool.sponsor_id === me
  const settled = yours ? "Yours" : pool.finished ? "Finished" : pool.joined || state === "joined" ? "Joined" : ""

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
        {!!pool.prize && (
          <p className={styles.prize}>{money(pool.prize, pool.prize_coin)} for everyone who finishes</p>
        )}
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

function Invite({ invite, me }: { invite: PoolInvite; me: string }) {
  const [state, setState] = useState<"idle" | "sending" | "in" | "no">("idle")
  const [error, setError] = useState("")
  const { pool, from } = invite
  const Picture = habitPicture(pool)

  const answer = async (yes: boolean) => {
    setState("sending")
    setError("")
    try {
      await (yes ? acceptInvite(invite.id, me) : declineInvite(invite.id))
      setState(yes ? "in" : "no")
    } catch (err) {
      setState("idle")
      setError(yes ? joinProblem(err) : "That didn’t send. Try again.")
    }
  }

  return (
    <section aria-label={`${from} invited you`} className={styles.ask}>
      <div className={styles.askPicture}>
        <Picture label={null} />
      </div>
      <div className={styles.askText}>
        <h2>{from} invited you</h2>
        <p role="status">
          {state === "in"
            ? `You’re in “${pool.name}”. Take today’s photo in the app to get going.`
            : state === "no"
              ? `OK. You won’t be in “${pool.name}”.`
              : `“${pool.name}”. ${habitLine(pool)}, ${pool.duration_days} days.`}
        </p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </div>
      {(state === "idle" || state === "sending") && (
        <div className={styles.askButtons}>
          <button
            type="button"
            className={`${styles.button} ${styles.small}`}
            aria-label={`Join ${pool.name}`}
            disabled={state === "sending"}
            onClick={() => answer(true)}
          >
            Join
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.small} ${styles.quiet}`}
            disabled={state === "sending"}
            onClick={() => answer(false)}
          >
            No thanks
          </button>
        </div>
      )}
    </section>
  )
}
