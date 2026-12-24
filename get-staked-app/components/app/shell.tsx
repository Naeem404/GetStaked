"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { landingFonts } from "@/components/landing/fonts"
import { useAuth } from "@/lib/auth-context"
import styles from "./app.module.css"

const LINKS = [
  { href: "/dashboard", name: "Your streak" },
  { href: "/pools", name: "Pools" },
  { href: "/leaderboard", name: "Leaderboard" },
]

/** The header every signed-in page shares. `sky` gives the page a blue top, like the streak screen. */
export function Shell({ sky, children }: { sky?: boolean; children: ReactNode }) {
  const path = usePathname()
  const { user, loading, signOut } = useAuth()

  return (
    <div className={`${landingFonts} ${styles.page}`}>
      <header className={`${styles.header} ${sky ? styles.sky : ""}`}>
        <Link href="/" className={styles.logo}>
          Get Staked
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          {LINKS.map(({ href, name }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {name}
            </Link>
          ))}
        </nav>
        {user ? (
          <button
            type="button"
            className={styles.logOut}
            onClick={async () => {
              await signOut()
              // A full load, because the streak page sends signed-out people to log in at the same moment.
              window.location.assign("/")
            }}
          >
            Log out
          </button>
        ) : (
          !loading && (
            <Link href="/auth" className={styles.logOut}>
              Log in
            </Link>
          )
        )}
      </header>
      <main>{children}</main>
    </div>
  )
}

/** What to show in place of something that is still loading, or couldn't be loaded. */
export function LoadingOr({ failed, what, onRetry }: { failed: boolean; what: string; onRetry: () => void }) {
  if (!failed) {
    return (
      <p role="status" className={styles.loading}>
        Loading…
      </p>
    )
  }
  return (
    <div role="alert" className={styles.problem}>
      <p>We can’t load {what}. Check your connection and try again.</p>
      <button type="button" className={styles.button} onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}

/** For someone who followed a link before logging in. They come back to it afterwards. */
export function LogInFirst({
  title,
  text,
  next,
  children,
}: {
  title: string
  text: string
  next: string
  /** Goes before the buttons. */
  children?: ReactNode
}) {
  const back = `next=${encodeURIComponent(next)}`
  return (
    <section className={styles.section}>
      <div className={styles.inner}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.lead}>{text}</p>
        <div className={styles.buttons}>
          {children}
          <Link href={`/auth?mode=signup&${back}`} className={styles.button}>
            Create an account
          </Link>
          <Link href={`/auth?${back}`} className={`${styles.button} ${styles.quiet}`}>
            Log in
          </Link>
        </div>
      </div>
    </section>
  )
}
