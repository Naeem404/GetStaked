// @ts-nocheck: runs on Deno (Supabase Edge Functions), not Node.js
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { fingerprint } from "./fingerprint.ts";
import { decide, fromPrint, prompt, waiting } from "./verdict.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
// Google retires these about once a year. Set GEMINI_MODEL to move on without a deploy.
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-3.6-flash";
const AI_TIMEOUT_MS = 25_000;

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
    const { proof_id } = await req.json();
    if (!proof_id) return reply({ error: "proof_id is required" }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return reply({ error: "Log in first" }, 401);

    // Everything the AI is told comes from the database, never from the caller.
    const { data: proof, error } = await db
      .from("proofs")
      .select("id, user_id, status, image_url, pools (name, proof_description)")
      .eq("id", proof_id)
      .single();
    if (error || !proof || proof.user_id !== user.id) return reply({ error: "Photo not found" }, 404);
    if (proof.status === "approved" || proof.status === "rejected") {
      return reply({ proof_id, status: proof.status, confidence: null, saw: "", reasoning: "Already decided.", flags: [] });
    }

    // Once the AI has said it isn't sure, a person decides. Asking again isn't a way round that.
    const { data: open } = await db
      .from("proof_reviews")
      .select("ai_confidence")
      .eq("proof_id", proof_id)
      .eq("status", "pending")
      .limit(1);
    if (open?.[0]?.ai_confidence != null) {
      return reply({ proof_id, ...waiting("Waiting for a person to decide."), needs_friend_review: true });
    }

    let decision;
    try {
      const photo = await download(db, proof);
      decision = (await seenBefore(db, proof_id, photo)) ?? (await look(photo, proof));
    } catch (err) {
      console.error("AI check failed:", err);
      decision = waiting("The AI check isn’t available right now.");
    }

    if (decision.status !== "needs_review") {
      const { error: saveError } = await db.rpc("process_proof_verification", {
        p_proof_id: proof_id,
        p_status: decision.status,
        p_confidence: decision.confidence,
        p_reasoning: decision.reasoning,
        p_flags: decision.flags,
      });
      if (saveError) {
        console.error("Could not save the verdict:", saveError);
        decision = waiting("The result couldn’t be saved.");
      }
    }
    if (decision.status === "needs_review") {
      const { error: queueError } = await db.rpc("queue_proof_review", {
        p_proof_id: proof_id,
        p_confidence: decision.confidence,
        p_reasoning: decision.reasoning,
      });
      // The photo is still pending either way, so nothing is approved by accident.
      if (queueError) console.error("Could not ask a person:", queueError);
    }

    return reply({ proof_id, ...decision, needs_friend_review: decision.status === "needs_review" });
  } catch (err) {
    console.error("verify-proof error:", err);
    return reply({ error: "Something went wrong" }, 500);
  }
});

async function download(db, proof) {
  // Only this player's own folder in our bucket. image_url is written by the app.
  const path = decodeURIComponent(proof.image_url.split("/proof-images/")[1]?.split("?")[0] ?? proof.image_url);
  if (!path.startsWith(`${proof.user_id}/`) || path.includes("..")) throw new Error("Photo is not in the player's folder");
  const { data: photo, error } = await db.storage.from("proof-images").download(path);
  if (error) throw error;
  return { type: photo.type || "image/jpeg", bytes: new Uint8Array(await photo.arrayBuffer()) };
}

/** Comes before the AI, so a repeat costs nothing to check. */
async function seenBefore(db, proofId, { bytes }) {
  const { file, look } = await fingerprint(bytes);
  const { data, error } = await db.rpc("check_photo_print", { p_proof_id: proofId, p_file_hash: file, p_look: look });
  if (error) throw error;
  return fromPrint(data);
}

async function look({ type, bytes }, proof) {
  if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");

  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));

  const ask = (config) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      body: JSON.stringify({
        contents: [{
          parts: [
            { inline_data: { mime_type: type, data: btoa(binary) } },
            { text: prompt(proof.pools?.name ?? "Habit", proof.pools?.proof_description ?? "the habit being done") },
          ],
        }],
        // Thinking counts towards this limit, so leave room for the answer.
        generationConfig: { maxOutputTokens: 4096, responseMimeType: "application/json", ...config },
      }),
    });

  let res = await ask({ thinkingConfig: { thinkingLevel: "low" } });
  // A model that doesn't take that setting says 400. Ask again without it.
  if (res.status === 400) res = await ask({});
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  return decide(text);
}
