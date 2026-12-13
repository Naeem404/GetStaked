"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Tables } from "@/lib/database.types";
import { useAuth } from "@/lib/auth-context";

export interface VerificationResult {
  status: "approved" | "rejected" | "needs_review" | "unknown";
  confidence: number;
  reasoning: string;
  flags: string[];
  needs_friend_review?: boolean;
}

export interface PendingProof {
  pool_id: string;
  member_id: string;
  pool_name: string;
  pool_emoji: string;
  proof_description: string;
  deadline: string;
  urgent: boolean;
  ends_at: string | null;
}

export function usePendingProofs() {
  const { user } = useAuth();
  const [pendingProofs, setPendingProofs] = useState<PendingProof[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingProofs = useCallback(async () => {
    if (!user) {
      setPendingProofs([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const today = new Date().toISOString().split("T")[0];

      const { data: memberships, error: memError } = await supabase
        .from("pool_members")
        .select(
          `
          id,
          pool_id,
          last_proof_date,
          pools (id, name, emoji, proof_description, ends_at, frequency, status)
        `
        )
        .eq("user_id", user.id)
        .eq("status", "active");

      if (memError) throw memError;

      const { data: todaysProofs } = await supabase
        .from("proofs")
        .select("pool_id")
        .eq("user_id", user.id)
        .gte("created_at", `${today}T00:00:00`)
        .lte("created_at", `${today}T23:59:59`);

      const submittedPoolIds = new Set(
        (todaysProofs || []).map((p) => p.pool_id)
      );

      const pending: PendingProof[] = [];

      for (const membership of memberships || []) {
        const pool = (
          membership as unknown as {
            pools: {
              id: string;
              name: string;
              emoji: string | null;
              proof_description: string;
              ends_at: string | null;
              status: string | null;
            } | null;
          }
        ).pools;
        if (!pool || pool.status !== "active") continue;

        const lastProofDate = membership.last_proof_date
          ? String(membership.last_proof_date).split("T")[0]
          : null;
        if (lastProofDate === today || submittedPoolIds.has(membership.pool_id))
          continue;

        const now = new Date();
        const midnight = new Date(now);
        midnight.setHours(24, 0, 0, 0);
        const hoursLeft = (midnight.getTime() - now.getTime()) / 3600000;

        pending.push({
          pool_id: membership.pool_id,
          member_id: membership.id,
          pool_name: pool.name,
          pool_emoji: pool.emoji || "🎯",
          proof_description: pool.proof_description,
          deadline:
            hoursLeft < 1
              ? `${Math.max(0, Math.round(hoursLeft * 60))}m left today`
              : `${Math.round(hoursLeft)}h left today`,
          urgent: hoursLeft < 6,
          ends_at: pool.ends_at,
        });
      }

      pending.sort((a, b) => Number(b.urgent) - Number(a.urgent));
      setPendingProofs(pending);
    } catch (err) {
      console.error("Error fetching pending proofs:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPendingProofs();
  }, [fetchPendingProofs]);

  return { pendingProofs, loading, refetch: fetchPendingProofs };
}

/**
 * Submit a photo proof: upload to Storage, insert the row,
 * then run AI verification via the verify-proof Edge Function.
 */
export async function submitProof(
  poolId: string,
  userId: string,
  memberId: string,
  imageFile: Blob
) {
  const fileName = `${userId}/${poolId}/${Date.now()}.jpg`;

  let imageUrl = "";
  try {
    const { error: uploadError } = await supabase.storage
      .from("proof-images")
      .upload(fileName, imageFile, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      if (uploadError.message?.includes("not found")) {
        return {
          data: null,
          error: { message: "Storage bucket not configured." },
        };
      }
      return { data: null, error: uploadError };
    }

    const { data: urlData } = supabase.storage
      .from("proof-images")
      .getPublicUrl(fileName);
    imageUrl = urlData.publicUrl;
  } catch (uploadErr) {
    return {
      data: null,
      error: {
        message: `Image upload failed: ${
          uploadErr instanceof Error ? uploadErr.message : "unknown"
        }`,
      },
    };
  }

  const { data, error } = await supabase
    .from("proofs")
    .insert({
      pool_id: poolId,
      user_id: userId,
      member_id: memberId,
      image_url: imageUrl,
    })
    .select()
    .single();

  if (error) {
    return {
      data: null,
      error: { message: `Failed to save proof: ${error.message}` },
    };
  }

  if (data) {
    supabase
      .from("activity_log")
      .insert({
        user_id: userId,
        pool_id: poolId,
        action: "proof_submitted",
        description: "Submitted photo proof",
      })
      .then(() => {});

    const { data: poolData } = await supabase
      .from("pools")
      .select("name, proof_description")
      .eq("id", poolId)
      .single();

    const verification = await verifyProof(
      data.id,
      imageUrl,
      poolData,
      userId,
      memberId,
      poolId
    );
    return { data, error: null, verification };
  }

  return { data, error: null, verification: null };
}

async function verifyProof(
  proofId: string,
  imageUrl: string,
  poolData: { name: string; proof_description: string } | null,
  userId: string,
  memberId: string,
  poolId: string
): Promise<VerificationResult> {
  try {
    const { data: result, error: fnError } = await supabase.functions.invoke(
      "verify-proof",
      {
        body: {
          proof_id: proofId,
          image_url: imageUrl,
          proof_description:
            poolData?.proof_description || "Complete the required activity",
          pool_name: poolData?.name || "Pool",
          pool_id: poolId,
          user_id: userId,
        },
      }
    );

    if (fnError || !result) {
      throw new Error(fnError?.message || "Verify function returned no data");
    }
    return {
      status: result.status || "approved",
      confidence: result.confidence ?? 0.75,
      reasoning: result.reasoning || "Verification complete.",
      flags: result.flags || [],
      needs_friend_review: result.needs_friend_review || false,
    };
  } catch (aiErr) {
    console.warn("AI verification unavailable, auto-approving:", aiErr);
    try {
      await supabase.rpc("process_proof_verification", {
        p_proof_id: proofId,
        p_status: "approved",
        p_confidence: 0.75,
        p_reasoning: "Auto-approved: AI verification service unavailable.",
        p_flags: JSON.stringify([]),
      });
    } catch (rpcErr) {
      console.warn("RPC fallback failed, manually updating:", rpcErr);
      const today = new Date().toISOString().split("T")[0];
      const yesterday = new Date(Date.now() - 86400000)
        .toISOString()
        .split("T")[0];
      await supabase
        .from("proofs")
        .update({ status: "approved", verified_at: new Date().toISOString() })
        .eq("id", proofId);

      const { data: curMember } = await supabase
        .from("pool_members")
        .select("current_streak, best_streak, days_completed, last_proof_date")
        .eq("id", memberId)
        .single();
      const lastDate = curMember?.last_proof_date
        ? String(curMember.last_proof_date).split("T")[0]
        : null;
      const newPoolStreak =
        lastDate === today
          ? curMember?.current_streak ?? 1
          : lastDate === yesterday
          ? (curMember?.current_streak ?? 0) + 1
          : 1;
      await supabase
        .from("pool_members")
        .update({
          last_proof_date: today,
          days_completed:
            (curMember?.days_completed ?? 0) + (lastDate === today ? 0 : 1),
          current_streak: newPoolStreak,
          best_streak: Math.max(curMember?.best_streak ?? 0, newPoolStreak),
        })
        .eq("id", memberId);

      await supabase.from("daily_habits").upsert(
        { user_id: userId, habit_date: today, proofs_count: 1 },
        { onConflict: "user_id,habit_date" }
      );
      const { data: memberData } = await supabase
        .from("pool_members")
        .select("current_streak")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("current_streak", { ascending: false })
        .limit(1)
        .single();
      const globalStreak = memberData?.current_streak ?? 1;
      const { data: profData } = await supabase
        .from("profiles")
        .select("current_streak, best_streak, total_proofs_submitted")
        .eq("id", userId)
        .single();
      await supabase
        .from("profiles")
        .update({
          current_streak: globalStreak,
          best_streak: Math.max(globalStreak, profData?.best_streak ?? 0),
          total_proofs_submitted:
            (profData?.total_proofs_submitted ?? 0) + 1,
        })
        .eq("id", userId);
    }
    return {
      status: "approved",
      confidence: 0.75,
      reasoning: "Auto-approved: AI verification service unavailable.",
      flags: [],
    };
  }
}

export function useRecentActivity(limit: number = 10) {
  const { user } = useAuth();
  const [activity, setActivity] = useState<Tables<"activity_log">[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivity = useCallback(async () => {
    if (!user) {
      setActivity([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("activity_log")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      setActivity(data || []);
    } catch (err) {
      console.error("Error fetching activity:", err);
    } finally {
      setLoading(false);
    }
  }, [user, limit]);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  return { activity, loading, refetch: fetchActivity };
}
