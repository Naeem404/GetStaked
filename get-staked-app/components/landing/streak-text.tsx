import { STREAK_TONES } from "./streak-data"
import styles from "./landing.module.css"

export const STREAK_COPY =
  "Get a photo approved and today turns green. Send more proof and it gets brighter. Miss a day and the square stays dark, and your streak starts over."

/** "Less to More" key under the streak grid. */
export function StreakLegend() {
  return (
    <>
      <div className={styles.legend}>
        <span>Less</span>
        {STREAK_TONES.map((tone) => (
          <span key={tone} aria-hidden="true" className={styles.legendSquare} style={{ background: tone }} />
        ))}
        <span>More</span>
      </div>
      <p className={styles.sampleNote}>Sample streak</p>
    </>
  )
}
