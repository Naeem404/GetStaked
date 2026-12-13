"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Tables } from "@/lib/database.types";
import { useAuth } from "@/lib/auth-context";
import { getDemoBalance, requestDemoAirdrop } from "@/lib/wallet";

export function useWallet() {
  const { user, profile, refreshProfile } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Tables<"transactions">[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWallet = useCallback(async () => {
    if (!user) {
      setBalance(0);
      setTransactions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const bal = await getDemoBalance(user.id);
      setBalance(bal);

      const { data } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(25);

      setTransactions(data || []);
    } catch (err) {
      console.error("Error fetching wallet:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWallet();
  }, [fetchWallet, profile?.sol_balance]);

  const airdrop = useCallback(async () => {
    if (!user) return { success: false, error: "Not signed in" };
    const result = await requestDemoAirdrop(user.id);
    if (result.success) {
      await refreshProfile();
      await fetchWallet();
    }
    return result;
  }, [user, refreshProfile, fetchWallet]);

  return {
    balance,
    transactions,
    loading,
    airdrop,
    refetch: fetchWallet,
  };
}
