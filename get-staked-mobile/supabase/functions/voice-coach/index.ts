// @ts-nocheck: runs on Deno (Supabase Edge Functions), not Node.js
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { coachLine } from "./lines.ts";

// Speaks the coach's line for right now. The words come from lines.ts, never from the
// caller, so nobody can spend the voice credits on text of their own.

const CLIPS_A_DAY = 20;
const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");

// ElevenLabs voice IDs for each persona
const VOICE_MAP: Record<string, string> = {
  drill_sergeant: "TxGEqnHWrfWFTfGW9XjX", // Josh — deep male, commanding
  hype_beast: "pNInz6obpgDQGcFmaJgB",     // Adam — energetic male
  gentle_guide: "21m00Tcm4TlvDq8ikWAM",   // Rachel — warm female, calm
};

// Per-persona voice tuning
const VOICE_SETTINGS: Record<string, { stability: number; similarity_boost: number; style: number }> = {
  drill_sergeant: { stability: 0.65, similarity_boost: 0.80, style: 0.4 },
  hype_beast: { stability: 0.35, similarity_boost: 0.85, style: 0.7 },
  gentle_guide: { stability: 0.80, similarity_boost: 0.70, style: 0.2 },
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const body = await req.json();
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return reply({ error: "Log in first" }, 401);

    const { data: profile } = await db.from("profiles").select("coach_persona, current_streak").eq("id", user.id).single();
    const persona = VOICE_MAP[body.persona] ? body.persona : profile?.coach_persona ?? "hype_beast";
    // The older web app sends a trigger and has no moment or streak.
    const moment = (body.moment ?? (body.trigger === "proof_verified" ? "done" : "todo")) === "done" ? "done" : "todo";
    const sent = Number(body.streak);
    const streak = Number.isInteger(sent) && sent >= 0 && sent < 10_000 ? sent : profile?.current_streak ?? 0;
    const message = coachLine(persona, moment, streak);

    return reply({ message, audio: (await hasClipsLeft(db, user.id)) ? await speak(persona, message) : null, persona });
  } catch (err) {
    console.error("voice-coach error:", err);
    return reply({ error: "Something went wrong" }, 500);
  }
});

/** Without a clear yes there's no clip, and the app uses the phone's own voice. */
async function hasClipsLeft(db, userId: string): Promise<boolean> {
  if (!ELEVENLABS_API_KEY) return false;
  const { data, error } = await db.rpc("use_one", {
    p_user_id: userId,
    p_what: "voice",
    p_most: CLIPS_A_DAY,
    p_every: "1 day",
  });
  if (error) console.error("Could not count the clip:", error);
  return data === true;
}

/** The line as base64 MP3, or null when there's no voice. The app then uses the phone's own. */
async function speak(persona: string, text: string): Promise<string | null> {
  if (!ELEVENLABS_API_KEY) return null;
  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_MAP[persona]}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": ELEVENLABS_API_KEY, Accept: "audio/mpeg" },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { ...VOICE_SETTINGS[persona], use_speaker_boost: true },
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  } catch (err) {
    console.error("Voice failed:", err);
    return null;
  }
}
