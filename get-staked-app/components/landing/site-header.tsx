"use client"

import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import styles from "./landing.module.css"

export function SiteHeader() {
  const { user } = useAuth()

  return (
    <header className={styles.header}>
      <a href="#top" className={styles.logo}>
        Get Staked
      </a>
      <nav aria-label="Main" className={styles.nav}>
        <a href="#streak">Streaks</a>
        <a href="#habits">Habits</a>
        <a href="#pays">Who pays</a>
        <a href="#faq">Questions</a>
        {user ? <Link href="/dashboard">Dashboard</Link> : <Link href="/auth">Sign in</Link>}
      </nav>
    </header>
  )
}
