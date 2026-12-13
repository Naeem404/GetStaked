import { supabase } from "./supabase";
import type { TablesUpdate } from "./database.types";

// ============================================
// Demo Wallet — Fake Currency System
// ============================================
// Uses Supabase profiles.sol_balance as the source of truth.
// Every new user starts with DEFAULT_BALANCE demo SOL.
// ============================================

const DEFAULT_BALANCE = 10.0;
const AIRDROP_AMOUNT = 5.0;

async function getProfileField(
  userId: string,
  field: string
): Promise<number | null> {
  const { data } = await supabase
    .from("profiles")
    .select(field)
    .eq("id", userId)
    .single();
  return data
    ? ((data as unknown as Record<string, number | null>)[field] ?? null)
    : null;
}

/**
 * Get the user's demo SOL balance. First-time users get DEFAULT_BALANCE.
 */
export async function getDemoBalance(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from("profiles")
    .select("sol_balance")
    .eq("id", userId)
    .single();

  if (error) {
    console.error("getDemoBalance error:", error);
    return 0;
  }

  if (data.sol_balance === null || data.sol_balance === undefined) {
    await supabase
      .from("profiles")
      .update({ sol_balance: DEFAULT_BALANCE })
      .eq("id", userId);
    return DEFAULT_BALANCE;
  }

  return data.sol_balance;
}

/**
 * Deduct demo SOL for a pool stake.
 */
export async function stakeDemo(
  userId: string,
  poolId: string,
  amount: number
): Promise<{
  success: boolean;
  newBalance?: number;
  txId?: string;
  error?: string;
}> {
  const balance = await getDemoBalance(userId);

  if (balance < amount) {
    return {
      success: false,
      error: `Insufficient balance. You have ${balance.toFixed(
        2
      )} SOL but need ${amount.toFixed(2)}.`,
    };
  }

  const newBalance = Math.round((balance - amount) * 1e6) / 1e6;
  const fakeTxSig = `demo_tx_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      sol_balance: newBalance,
      total_sol_staked:
        ((await getProfileField(userId, "total_sol_staked")) ?? 0) + amount,
    })
    .eq("id", userId);

  if (updateError) {
    return {
      success: false,
      error: `Balance update failed: ${updateError.message}`,
    };
  }

  await supabase
    .from("transactions")
    .insert({
      user_id: userId,
      pool_id: poolId,
      type: "stake_deposit",
      amount,
      tx_signature: fakeTxSig,
      status: "confirmed",
    })
    .then(() => {});

  return { success: true, newBalance, txId: fakeTxSig };
}

/**
 * Credit demo SOL (winnings, refund, or airdrop).
 */
export async function creditDemo(
  userId: string,
  amount: number,
  reason: "airdrop" | "winnings" | "refund",
  poolId?: string
): Promise<{ success: boolean; newBalance?: number; error?: string }> {
  const balance = await getDemoBalance(userId);
  const newBalance = Math.round((balance + amount) * 1e6) / 1e6;

  const updates: TablesUpdate<"profiles"> = { sol_balance: newBalance };
  if (reason === "winnings") {
    updates.total_sol_earned =
      ((await getProfileField(userId, "total_sol_earned")) ?? 0) + amount;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId);

  if (error) return { success: false, error: error.message };

  if (reason !== "airdrop") {
    const txType = reason === "winnings" ? "winnings_claim" : "stake_refund";
    await supabase
      .from("transactions")
      .insert({
        user_id: userId,
        pool_id: poolId || null,
        type: txType,
        amount,
        tx_signature: `demo_${reason}_${Date.now()}`,
        status: "confirmed",
      })
      .then(() => {});
  }

  await supabase
    .from("activity_log")
    .insert({
      user_id: userId,
      action: reason === "airdrop" ? "demo_airdrop" : `demo_${reason}`,
      description: `${
        reason === "airdrop" ? "Received" : "Earned"
      } ${amount} demo SOL`,
    })
    .then(() => {});

  return { success: true, newBalance };
}

/**
 * Request a free demo airdrop (5 SOL).
 */
export async function requestDemoAirdrop(
  userId: string
): Promise<{ success: boolean; newBalance?: number; error?: string }> {
  return creditDemo(userId, AIRDROP_AMOUNT, "airdrop");
}
