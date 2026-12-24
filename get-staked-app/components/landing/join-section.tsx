import Link from "next/link"
import { JoinFilm } from "./join-film"
import shared from "./landing.module.css"
import styles from "./sections.module.css"

export function JoinSection() {
  return (
    <section id="join" className={styles.join}>
      <div className={styles.joinText}>
        <h2 className={styles.joinTitle}>Day 1 is blank.</h2>
        <p className={styles.joinLead}>Go do the thing. We’ll be here for the photo.</p>
        <Link href="/auth" className={`${shared.button} ${styles.joinButton}`}>
          Start staking
        </Link>
      </div>
      <JoinFilm />
    </section>
  )
}
