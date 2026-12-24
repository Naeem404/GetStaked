import bs58 from 'bs58';

// Get Staked only ever keeps a wallet's public address. Rewards are on Solana's test
// network, so they have no real value yet.

/** From phantom.com/portal, for the verified getstaked.ca app. It isn't a secret. */
export const PHANTOM_APP_ID = '0937f4f9-56ea-48c0-8697-973210b43b4f';

/** 25 SOL, or 1,250.5 USDC. */
export const plain = (amount: number) => amount.toLocaleString('en', { maximumFractionDigits: 4 });
export const money = (amount: number, coin: string | null | undefined) => `${plain(amount)} ${coin ?? 'SOL'}`;

export const payoutLink = (signature: string) =>
  `https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=devnet`;

/** What's wrong with a typed address, or nothing. */
export function addressProblem(address: string): string {
  if (!address) return 'Paste your address first.';
  try {
    if (bs58.decode(address).length === 32) return '';
  } catch {
    // Not even the right letters.
  }
  return 'That isn’t a Solana address. Copy it again from your wallet.';
}
