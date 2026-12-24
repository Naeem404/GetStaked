import { STREAK_TONES } from "./streak-data"
import shared from "./landing.module.css"
import styles from "./sections.module.css"

/** Sample names. `recent` holds the last 14 days as brightness levels, where 0 is a missed day. */
const FRIENDS = [
  { name: "Maya", days: 33, color: "#EE4B55", recent: [2, 3, 2, 3, 2, 4, 3, 4, 3, 3, 2, 2, 3, 2] },
  { name: "Jordan", days: 27, color: "#2FA394", recent: [4, 3, 2, 4, 4, 3, 3, 4, 3, 3, 4, 4, 3, 3] },
  { name: "Sam", days: 19, color: "#F6B545", ink: true, recent: [4, 3, 3, 2, 3, 3, 3, 4, 3, 4, 3, 3, 3, 4] },
  { name: "You", days: 12, color: "#2B3250", you: true, recent: [2, 0, 4, 4, 4, 3, 2, 3, 3, 2, 3, 4, 2, 2] },
  { name: "Ines", days: 8, color: "#78B4DB", ink: true, recent: [2, 2, 2, 2, 2, 0, 4, 2, 4, 2, 3, 3, 3, 4] },
]

const MISSED = "#DDE3F0"

export function FriendsSection() {
  return (
    <section id="friends" className={`${shared.section} ${styles.friends}`}>
      <div className={`${shared.inner} ${shared.split}`}>
        <div className={styles.friendsText}>
          <h2 className={shared.title}>
            Your friends
            <br />
            can see
            <br />
            that gap.
          </h2>
          <p className={shared.lead}>
            Join a pool together, or start a private one. The leaderboard ranks the longest streaks, and everyone sees who
            kept going.
          </p>
        </div>
        <div className={styles.board}>
          <ol className={styles.boardList}>
            {FRIENDS.map(({ name, days, color, ink, you, recent }) => (
              <li key={name} className={`${styles.friend} ${you ? styles.friendYou : ""}`}>
                <span
                  aria-hidden="true"
                  className={styles.avatar}
                  style={{ background: color, color: ink ? "#1B2033" : "#fff" }}
                >
                  {name[0]}
                </span>
                <span className={styles.friendName}>{name}</span>
                <span aria-hidden="true" className={styles.recent}>
                  {recent.map((level, i) => (
                    <span key={i} style={{ background: level ? STREAK_TONES[level] : MISSED }} />
                  ))}
                </span>
                <span className={styles.friendDays}>
                  <b>{days}</b> days
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.boardNote}>Sample names. Squares show the last 14 days.</p>
        </div>
      </div>
    </section>
  )
}
