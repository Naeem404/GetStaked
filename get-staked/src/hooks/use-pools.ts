"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Tables, TablesInsert } from "@/lib/database.types";
import { useAuth } from "@/lib/auth-context";
import { stakeDemo } from "@/lib/wallet";

export type Pool = Tables<"pools">;
export type PoolMember = Tables<"pool_members">;

export interface PoolWithMembers extends Pool {
  pool_members: (PoolMember & { profiles: Tables<"profiles"> | null })[];
  my_membership?: PoolMember | null;
}

const MEMBER_SELECT = `
  *,
  pool_members (
    *,
    profiles (id, display_name, avatar_url, wallet_address)
  )
`;

export function usePools(category?: string) {
  const [pools, setPools] = useState<PoolWithMembers[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPools = useCallback(async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("pools")
        .select(MEMBER_SELECT)
        .in("status", ["waiting", "active"])
        .order("is_hot", { ascending: false })
        .order("created_at", { ascending: false });

      if (category && category !== "all") {
        query = query.eq(
          "category",
          category as NonNullable<Pool["category"]>
        );
      }

      const { data, error } = await query;
      if (error) throw error;
      setPools(
        ((data as PoolWithMembers[]) || []).map((p) => ({
          ...p,
          is_private: p.is_private ?? false,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pools");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  return { pools, loading, error, refetch: fetchPools };
}

export function useMyPools() {
  const { user } = useAuth();
  const [pools, setPools] = useState<PoolWithMembers[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMyPools = useCallback(async () => {
    if (!user) {
      setPools([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: memberships, error: memError } = await supabase
        .from("pool_members")
        .select("pool_id")
        .eq("user_id", user.id)
        .in("status", ["active", "completed"]);

      if (memError) throw memError;

      if (!memberships || memberships.length === 0) {
        setPools([]);
        return;
      }

      const poolIds = memberships.map((m) => m.pool_id);

      const { data, error } = await supabase
        .from("pools")
        .select(MEMBER_SELECT)
        .in("id", poolIds)
        .in("status", ["active", "waiting", "settling"])
        .order("created_at", { ascending: false });

      if (error) throw error;

      setPools(
        ((data as PoolWithMembers[]) || []).map((pool) => ({
          ...pool,
          my_membership:
            pool.pool_members?.find((m) => m.user_id === user.id) || null,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pools");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMyPools();
  }, [fetchMyPools]);

  return { pools, loading, error, refetch: fetchMyPools };
}

export function usePoolDetail(poolId: string | null) {
  const { user } = useAuth();
  const [pool, setPool] = useState<PoolWithMembers | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPool = useCallback(async () => {
    if (!poolId) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("pools")
        .select(MEMBER_SELECT)
        .eq("id", poolId)
        .single();

      if (error) throw error;

      const typed = data as PoolWithMembers;
      setPool({
        ...typed,
        my_membership:
          typed.pool_members?.find((m) => m.user_id === user?.id) || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pool");
    } finally {
      setLoading(false);
    }
  }, [poolId, user]);

  useEffect(() => {
    fetchPool();
  }, [fetchPool]);

  return { pool, loading, error, refetch: fetchPool };
}

/**
 * Join a pool: checks capacity/status, deducts the demo stake,
 * creates the membership and updates pool counts.
 */
export async function joinPool(poolId: string, userId: string) {
  const { data: poolCheck } = await supabase
    .from("pools")
    .select("current_players, max_players, stake_amount, status")
    .eq("id", poolId)
    .single();

  if (poolCheck) {
    if ((poolCheck.current_players ?? 0) >= poolCheck.max_players) {
      return { data: null, error: { message: "Pool is full" } };
    }
    if (poolCheck.status !== "waiting" && poolCheck.status !== "active") {
      return {
        data: null,
        error: { message: "Pool is no longer accepting players" },
      };
    }
  }

  const { data: existing } = await supabase
    .from("pool_members")
    .select("id")
    .eq("pool_id", poolId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    return { data: null, error: { message: "Already a member of this pool" } };
  }

  // Deduct the stake from the demo wallet
  const stakeAmount = poolCheck?.stake_amount ?? 0;
  let txSig: string | null = null;
  if (stakeAmount > 0) {
    const stake = await stakeDemo(userId, poolId, stakeAmount);
    if (!stake.success) {
      return { data: null, error: { message: stake.error || "Stake failed" } };
    }
    txSig = stake.txId ?? null;
  }

  const { data, error } = await supabase
    .from("pool_members")
    .insert({
      pool_id: poolId,
      user_id: userId,
      status: "active",
      stake_tx_signature: txSig,
    })
    .select()
    .single();

  if (error) {
    return { data, error };
  }

  // Pool counters (current_players, pot_size, status, starts_at, ends_at)
  // are maintained by the on_pool_member_join DB trigger.
  supabase
    .from("activity_log")
    .insert({
      user_id: userId,
      pool_id: poolId,
      action: "pool_joined",
      description: "Joined a stake pool",
    })
    .then(() => {});

  const { data: prof } = await supabase
    .from("profiles")
    .select("total_pools_joined")
    .eq("id", userId)
    .single();
  await supabase
    .from("profiles")
    .update({ total_pools_joined: (prof?.total_pools_joined ?? 0) + 1 })
    .eq("id", userId);

  return { data, error: null };
}

export async function createPool(pool: TablesInsert<"pools">) {
  const { data, error } = await supabase
    .from("pools")
    .insert(pool)
    .select()
    .single();

  if (data && !error) {
    // The on_pool_member_join trigger increments current_players and
    // pot_size, so no manual counter update is needed here.
    await supabase.from("pool_members").insert({
      pool_id: data.id,
      user_id: pool.creator_id,
      status: "active",
    });

    await supabase.from("activity_log").insert({
      user_id: pool.creator_id,
      pool_id: data.id,
      action: "pool_created",
      description: `Created pool: ${pool.name}`,
    });
  }

  return { data, error };
}
