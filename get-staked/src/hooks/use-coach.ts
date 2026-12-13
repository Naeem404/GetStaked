"use client";

import { useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";

export type CoachPersona = "drill_sergeant" | "hype_beast" | "gentle_guide";

export type CoachTrigger =
  | "morning_reminder"
  | "streak_broken"
  | "proof_verified"
  | "proof_rejected"
  | "pool_won"
  | "pool_joined"
  | "milestone_streak"
  | "idle_reminder"
  | "someone_failed";

interface CoachResponse {
  message: string;
  audio?: string | null; // base64 mp3 from ElevenLabs
}

const FALLBACK_MESSAGES: Record<CoachPersona, Record<string, string>> = {
  drill_sergeant: {
    morning_reminder: "Proof is due. Don't let your SOL walk.",
    streak_broken: "You broke the streak. Get back in there.",
    proof_verified: "Proof approved. Streak continues. Keep pushing.",
    default: "Stay disciplined. Money's on the line.",
  },
  hype_beast: {
    morning_reminder: "LET'S GOOO! Submit that proof!",
    streak_broken: "Tough break! New pool, new fire!",
    proof_verified: "FIRE! Streak extended!",
    default: "You're crushing it!",
  },
  gentle_guide: {
    morning_reminder: "Gentle reminder: your proof is due today.",
    streak_broken: "Setbacks happen. What matters is starting again.",
    proof_verified: "Beautiful work. Your consistency is showing.",
    default: "One day at a time. You've got this.",
  },
};

export function useCoach() {
  const { user, profile } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const persona: CoachPersona =
    (profile?.coach_persona as CoachPersona) || "drill_sergeant";

  const playBase64Audio = useCallback((base64: string) => {
    try {
      audioRef.current?.pause();
      const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
      audioRef.current = audio;
      audio.onplay = () => setSpeaking(true);
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => setSpeaking(false);
      audio.play().catch(() => setSpeaking(false));
    } catch {
      setSpeaking(false);
    }
  }, []);

  const trigger = useCallback(
    async (triggerType: CoachTrigger, context?: Record<string, unknown>) => {
      if (!user) return null;
      setLoading(true);

      try {
        const { data, error } = await supabase.functions.invoke(
          "voice-coach",
          {
            body: {
              user_id: user.id,
              persona,
              trigger: triggerType,
              context,
            },
          }
        );

        const result = data as CoachResponse | null;
        if (error || !result?.message) throw error || new Error("no message");

        setMessage(result.message);

        // Play ElevenLabs audio if returned
        if (result.audio) {
          playBase64Audio(result.audio);
        }

        return result.message;
      } catch (err) {
        console.warn("Coach unavailable, using fallback:", err);
        const fallback =
          FALLBACK_MESSAGES[persona][triggerType] ||
          FALLBACK_MESSAGES[persona].default;
        setMessage(fallback);
        return fallback;
      } finally {
        setLoading(false);
      }
    },
    [user, persona, playBase64Audio]
  );

  const speak = useCallback(
    (text?: string) => {
      const toSpeak = text || message;
      if (!toSpeak) return;
      // Browser TTS fallback when no ElevenLabs audio is available
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(toSpeak);
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
      }
    },
    [message]
  );

  const dismiss = useCallback(() => {
    setMessage(null);
    audioRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  return { message, speaking, loading, persona, trigger, speak, dismiss };
}
