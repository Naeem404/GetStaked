import Link from "next/link"
import styles from "./landing.module.css"

/** Headline, one line of explanation and the main button. Sizes come from the surrounding layout. */
export function HeroText() {
  return (
    <>
      <h1 className={styles.heroTitle}>
        Pics or
        <br />
        it didn’t
        <br />
        happen.
      </h1>
      <p className={styles.heroLead}>
        Build a daily streak with photo proof. It’s free to join, and when you reach the goal, a sponsor pays you in SOL.
      </p>
      <Link href="/auth" className={styles.button}>
        Start staking
      </Link>
    </>
  )
}
