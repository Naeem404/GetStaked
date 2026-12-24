"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export interface Voice {
  rate: number
  pitch: number
}

/** Rate and pitch give the browser's own voice a different mood for each coach. */
export const COACH_VOICES = {
  drill_sergeant: { rate: 1.1, pitch: 0.6 },
  hype_beast: { rate: 1.2, pitch: 1.4 },
  gentle_guide: { rate: 0.85, pitch: 1.05 },
} satisfies Record<string, Voice>

/** Reads quotes aloud, one at a time. Asking for the one that's playing stops it. */
export function useSpeech() {
  const [speaking, setSpeaking] = useState<string | null>(null)
  const current = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(
    () => () => {
      if (current.current) window.speechSynthesis.cancel()
    },
    [],
  )

  const toggle = useCallback(
    (key: string, quote: string, voice: Voice) => {
      if (!("speechSynthesis" in window)) return
      const stopping = speaking === key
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
      setSpeaking(key)
      window.speechSynthesis.speak(line)
    },
    [speaking],
  )

  return { speaking, toggle }
}
