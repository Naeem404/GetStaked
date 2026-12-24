import { supabase } from './supabase';

// The vault function holds sponsors' prizes on Solana's test network. The app can only ask
// it for things. It decides, and it alone can move the money.

export class VaultError extends Error {
  constructor(public reason: string) {
    super(`The vault said no: ${reason}`);
  }
}

async function ask<T>(action: string, more: object = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke('vault', { body: { action, ...more } });
  if (!error) return data as T;
  const answer = await error.context?.json?.().catch(() => null);
  throw new VaultError(answer?.error ?? 'offline');
}

export interface Draft {
  name: string;
  category: string;
  rule: string;
  days: number;
  join_days: number;
  ask_photos: boolean;
  prize: number;
  coin: 'SOL' | 'USDC';
  spots: number;
}

export const createChallenge = (draft: Draft) => ask<{ id: string; vault: string }>('create', draft);
/** A deposit for a wallet to approve, or null when it's all there already. */
export const depositFrom = (id: string, from: string) =>
  ask<{ transaction: string | null }>('deposit', { id, from }).then((answer) => answer.transaction);
export const checkFunded = (id: string) => ask<{ funded: boolean; held?: number }>('check', { id });
export const cancelChallenge = (id: string) => ask<{ cancelled: boolean }>('cancel', { id });
export const takeBack = (id: string) => ask<{ amount: number }>('back', { id });
/** Settles whatever has ended and pays anyone who is owed. */
export const runVault = () => ask('run');

/** What to tell someone when the vault can't do it. */
export function vaultProblem(err: unknown): string {
  const reason = err instanceof VaultError ? err.reason : '';
  if (reason === 'no_wallet') return 'Connect your wallet first, so we know where to send it.';
  if (reason === 'too_many') return 'You have a lot of unfunded challenges. Cancel one first.';
  if (reason === 'bad_challenge') return 'Something in this challenge isn’t right. Go back and check it.';
  if (reason === 'cancelled') return 'This challenge was cancelled.';
  return 'We can’t reach the vault right now. Your money is safe. Try again in a minute.';
}
