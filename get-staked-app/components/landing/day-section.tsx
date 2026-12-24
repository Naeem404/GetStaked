import { DayScroll } from "./day-scroll"
import { DAY_STEPS } from "./day-steps"
import shared from "./landing.module.css"
import styles from "./day.module.css"

export function DaySection() {
  return (
    <section id="day" className={styles.day}>
      <div className={styles.intro}>
        <h2 className={`${shared.title} ${styles.introTitle}`}>
          One photo a day.
          <br />
          That’s it.
        </h2>
        <p className={`${shared.lead} ${styles.introText}`}>
          You were going to do the habit anyway. Here’s what a day looks like when someone’s counting on you.
        </p>
      </div>

      <DayScroll />

      {/* Stands in for the scene with reduced motion and on very small screens. Never shown next to it. */}
      <div className={styles.pictures}>
        {DAY_STEPS.map(({ time, title, text, sky, Picture }, i) => (
          <div key={time} className={styles.panel} style={{ background: sky, color: i === 3 ? "#fff" : undefined }}>
            <div className={styles.panelText}>
              <div className={styles.panelTime}>{time}</div>
              <h3 className={styles.panelTitle}>{title}</h3>
              <p className={styles.panelBody}>{text}</p>
            </div>
            <div className={styles.panelPicture}>
              <Picture />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
