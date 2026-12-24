"use client"

import { COACH_VOICES, useSpeech } from "@/hooks/use-speech"
import { MegaphoneDrawing, TeacupDrawing, WhistleDrawing } from "./drawings/coach-pictures"
import shared from "./landing.module.css"
import styles from "./sections.module.css"

const COACHES = [
  {
    name: "Drill Sergeant",
    quote: "I haven’t seen your proof. You’ve got six hours. Move.",
    voice: COACH_VOICES.drill_sergeant,
    Picture: WhistleDrawing,
  },
  {
    name: "Hype Beast",
    quote: "Twelve days straight! Go get number thirteen!",
    voice: COACH_VOICES.hype_beast,
    Picture: MegaphoneDrawing,
  },
  {
    name: "Gentle Guide",
    quote: "You’ve shown up twelve days in a row. One small step tonight.",
    voice: COACH_VOICES.gentle_guide,
    Picture: TeacupDrawing,
  },
]

export function CoachSection() {
  const { speaking, toggle } = useSpeech()

  return (
    <section id="coach" className={`${shared.section} ${styles.coach}`}>
      <div className={shared.inner}>
        <h2 className={shared.title}>
          It’s 6pm.
          <br />
          No photo yet.
        </h2>
        <p className={`${shared.lead} ${styles.coachLead}`}>
          Your AI coach notices. You choose how it tells you, and it talks out loud.
        </p>
        <div className={styles.coaches}>
          {COACHES.map((coach) => {
            const playing = speaking === coach.name
            return (
              <div key={coach.name} className={styles.coachCard}>
                <div className={styles.coachPicture}>
                  <coach.Picture />
                </div>
                <blockquote className={styles.quote}>“{coach.quote}”</blockquote>
                <div className={styles.coachPlay}>
                  <button
                    type="button"
                    aria-label={`${playing ? "Stop" : "Play"} ${coach.name}`}
                    onClick={() => toggle(coach.name, coach.quote, coach.voice)}
                    className={styles.playButton}
                  >
                    <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
                      <path d={playing ? "M4 4H16V16H4Z" : "M5 2L17 10L5 18Z"} fill="#1B2033" />
                    </svg>
                  </button>
                  <span>{coach.name}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
