import { HabitCards } from "./habit-cards"
import shared from "./landing.module.css"
import styles from "./sections.module.css"

export function HabitsSection() {
  return (
    <section id="habits" className={`${shared.section} ${styles.habits}`}>
      <div className={shared.inner}>
        <div className={styles.habitsIntro}>
          <h2 className={`${shared.title} ${styles.habitsTitle}`}>
            What will you
            <br />
            show up for?
          </h2>
          <p className={`${shared.lead} ${styles.habitsLead}`}>
            Pick a card to join that pool, or start a private one with friends. Turn a card over to see the photo you’d
            need to take.
          </p>
        </div>
        <HabitCards />
      </div>
    </section>
  )
}
