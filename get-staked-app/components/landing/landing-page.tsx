import { CoachSection } from "./coach-section"
import { DaySection } from "./day-section"
import { FaqSection } from "./faq-section"
import { FilmToStreak } from "./film-to-streak"
import { landingFonts } from "./fonts"
import { FriendsSection } from "./friends-section"
import { HabitsSection } from "./habits-section"
import { JoinSection } from "./join-section"
import { OpeningStill } from "./opening-still"
import { PaysSection } from "./pays-section"
import { SiteFooter } from "./site-footer"
import { StreakStill } from "./streak-still"
import styles from "./landing.module.css"

export function LandingPage() {
  return (
    <div id="top" className={`${landingFonts} ${styles.page}`}>
      <main>
        {/* The stylesheet shows either the pinned scene or the two still sections, never both. */}
        <OpeningStill />
        <FilmToStreak />
        <div id="streak" className={styles.streakAnchor} />
        <StreakStill />
        <DaySection />
        <HabitsSection />
        <PaysSection />
        <FriendsSection />
        <CoachSection />
        <FaqSection />
        <JoinSection />
      </main>
      <SiteFooter />
    </div>
  )
}
