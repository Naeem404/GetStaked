import { CELL, PITCH, PROVEN_DAYS, STREAK_DAYS, STREAK_LEVELS, STREAK_TONES, cellPosition } from "./streak-data"
import { STREAK_COPY, StreakLegend } from "./streak-text"
import styles from "./landing.module.css"

/** The finished streak section without scroll animation. */
export function StreakStill() {
  return (
    <section className={`${styles.still} ${styles.section} ${styles.streak}`}>
      <div className={`${styles.inner} ${styles.split}`}>
        <div className={styles.streakText}>
          <h2 className={styles.title}>
            Every photo
            <br />
            lights up
            <br />
            a square.
          </h2>
          <p className={styles.lead}>{STREAK_COPY}</p>
          <div className={styles.stats}>
            <div>
              <span className={`${styles.statNumber} ${styles.statStreak}`}>{STREAK_DAYS}</span> day streak
            </div>
            <div>
              <span className={styles.statNumber}>{PROVEN_DAYS}</span> days proven
            </div>
          </div>
        </div>
        <div className={styles.streakGrid}>
          <div className={styles.gridEnds}>
            <span>21 weeks ago</span>
            <span>Today</span>
          </div>
          <svg
            viewBox="-2 -2 372 124"
            role="img"
            aria-label={`Streak grid for 21 weeks, ending in a ${STREAK_DAYS}-day streak`}
            className={styles.gridDrawing}
          >
            {STREAK_LEVELS.map((level, daysAgo) => {
              const { column, row } = cellPosition(daysAgo)
              return (
                <rect
                  key={daysAgo}
                  x={column * PITCH}
                  y={row * PITCH}
                  width={CELL}
                  height={CELL}
                  rx="3"
                  fill={STREAK_TONES[level]}
                  {...(daysAgo === 0 ? { stroke: "#fff", strokeWidth: 1.8 } : {})}
                />
              )
            })}
          </svg>
          <div className={styles.gridKey}>
            <StreakLegend />
          </div>
        </div>
      </div>
    </section>
  )
}
