import { BookDrawing } from "./drawings/book"
import { GymDrawing } from "./drawings/gym"
import { PencilRing } from "./drawings/pencil-ring"
import { ShoeDrawing } from "./drawings/shoe"
import { HeroText } from "./hero-text"
import { SiteHeader } from "./site-header"
import styles from "./landing.module.css"

/** The opening without scroll animation: for reduced motion and screens too small to pin the scene. */
export function OpeningStill() {
  return (
    <section className={`${styles.still} ${styles.opening}`}>
      <SiteHeader />
      <div className={styles.openingRow}>
        <div className={styles.openingText}>
          <HeroText />
        </div>
        <div className={styles.reel}>
          <div className={styles.film}>
            <div aria-hidden="true" className={styles.holes} />
            <div className={styles.filmFrames}>
              <div className={styles.filmFrame}>
                <ShoeDrawing />
              </div>
              <div className={styles.filmNumber}>11</div>
              <div className={styles.filmFrameToday}>
                <GymDrawing />
                <PencilRing />
              </div>
              <div className={styles.filmNumber}>12</div>
              <div className={styles.filmFrame}>
                <BookDrawing />
              </div>
              <div className={styles.filmNumber}>13</div>
            </div>
            <div aria-hidden="true" className={styles.holes} />
          </div>
        </div>
      </div>
    </section>
  )
}
