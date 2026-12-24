"use client"

import { useEffect, useRef, useState } from "react"
import { MegaphoneDrawing, TeacupDrawing, WhistleDrawing } from "./drawings/coach-pictures"
import shared from "./landing.module.css"
import styles from "./sections.module.css"

/** Rate and pitch give the browser's own voice a different mood for each coach. */
const COACHES = [
  {
    name: "Drill Sergeant",
    quote: "I haven’t seen your proof. You’ve got six hours. Move.",
    voice: { rate: 1.1, pitch: 0.6 },
    Picture: WhistleDrawing,
  },
  {
    name: "Hype Beast",
    quote: "Twelve days straight! Go get number thirteen!",
    voice: { rate: 1.2, pitch: 1.4 },
    Picture: MegaphoneDrawing,
  },
  {
    name: "Gentle Guide",
    quote: "You’ve shown up twelve days in a row. One small step tonight.",
    voice: { rate: 0.85, pitch: 1.05 },
    Picture: TeacupDrawing,
  },
]

export function CoachSection() {
  const [speaking, setSpeaking] = useState<string | null>(null)
  const current = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(
    () => () => {
      if (current.current) window.speechSynthesis.cancel()
    },
    [],
  )

  function toggle({ name, quote, voice }: (typeof COACHES)[number]) {
    if (!("speechSynthesis" in window)) return
    const stopping = speaking === name
    current.current = null
    window.speechSynthesis.cancel()
    setSpeaking(null)
    if (stopping) return

    const line = new SpeechSynthesisUtterance(quote)
    line.lang = "en-US"
    line.rate = voice.rate
    line.pitch = voice.pitch
    // Cancelling one quote ends it late, after the next has begun, so only the current one counts.
    line.onend = line.onerror = () => {
      if (current.current !== line) return
      current.current = null
      setSpeaking(null)
    }
    current.current = line
    setSpeaking(name)
    window.speechSynthesis.speak(line)
  }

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
                    onClick={() => toggle(coach)}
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
