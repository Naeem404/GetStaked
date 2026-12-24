// @ts-nocheck: runs on Deno (Supabase Edge Functions), not Node.js
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  type TransactionInstruction,
} from 'npm:@solana/web3.js@1.98.4';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from 'npm:@solana/spl-token@0.4.14';
import bs58 from 'npm:bs58@6.0.0';

// Everything that touches Solana. Test network only: `onDevnet` is checked against the
// chain itself before anything is signed, whatever the settings say.

const DEVNET_RPC = 'https://api.devnet.solana.com';
const DEVNET_GENESIS = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG';
/** Circle's test USDC. */
const DEVNET_USDC = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU');

export type Coin = 'SOL' | 'USDC';
const DECIMALS: Record<Coin, number> = { SOL: 9, USDC: 6 };

/** Coins as the whole number of tiny units Solana counts in, without rounding errors. */
export const toUnits = (amount: number | string, coin: Coin): bigint =>
  BigInt(Number(amount).toFixed(DECIMALS[coin]).replace('.', ''));
export const fromUnits = (units: bigint, coin: Coin): number => Number(units) / 10 ** DECIMALS[coin];

export const connect = (rpc = '') =>
  new Connection(/devnet|localhost|127\.0\.0\.1/.test(rpc) ? rpc : DEVNET_RPC, 'confirmed');

export async function onDevnet(chain: Connection) {
  if ((await chain.getGenesisHash()) !== DEVNET_GENESIS) throw new Error('This is not Solana devnet');
}

/**
 * Every challenge has a vault of its own, worked out from one secret and its id. No key
 * is ever written down. Losing the secret loses the vaults, so it must be kept safe.
 */
async function derive(secret: string, name: string): Promise<Keypair> {
  if (secret.length < 32) throw new Error('VAULT_SECRET is missing or too short');
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const seed = await crypto.subtle.sign('HMAC', key, text.encode(`getstaked/devnet/${name}`));
  return Keypair.fromSeed(new Uint8Array(seed));
}
export const vaultOf = (secret: string, challengeId: string) => derive(secret, `vault/${challengeId}`);
/** Pays Solana's own small fees, so a vault always holds exactly the prizes. */
export const feePayer = (secret: string) => derive(secret, 'fees');

export async function balance(chain: Connection, owner: PublicKey, coin: Coin): Promise<bigint> {
  if (coin === 'SOL') return BigInt(await chain.getBalance(owner));
  const account = getAssociatedTokenAddressSync(DEVNET_USDC, owner, true);
  if (!(await chain.getAccountInfo(account))) return 0n;
  return BigInt((await chain.getTokenAccountBalance(account)).value.amount);
}

function transfer(from: PublicKey, to: PublicKey, units: bigint, coin: Coin, payer: PublicKey): TransactionInstruction[] {
  if (coin === 'SOL') return [SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports: units })];
  const source = getAssociatedTokenAddressSync(DEVNET_USDC, from, true);
  const target = getAssociatedTokenAddressSync(DEVNET_USDC, to, true);
  return [
    createAssociatedTokenAccountIdempotentInstruction(payer, target, to, DEVNET_USDC),
    createTransferCheckedInstruction(source, DEVNET_USDC, target, from, units, DECIMALS.USDC),
  ];
}

/** A deposit for the sponsor's own wallet to approve. Nothing moves until they do. */
export async function depositFor(chain: Connection, from: PublicKey, vault: PublicKey, units: bigint, coin: Coin) {
  const { blockhash, lastValidBlockHeight } = await chain.getLatestBlockhash('confirmed');
  const tx = new Transaction({ feePayer: from, blockhash, lastValidBlockHeight });
  tx.add(...transfer(from, vault, units, coin, from));
  return tx.serialize({ requireAllSignatures: false }).toString('base64');
}

/** A payment out of a vault, signed but not sent. */
export async function signPayment(chain: Connection, vault: Keypair, payer: Keypair, to: string, units: bigint, coin: Coin) {
  const { blockhash, lastValidBlockHeight } = await chain.getLatestBlockhash('confirmed');
  const tx = new Transaction({ feePayer: payer.publicKey, blockhash, lastValidBlockHeight });
  tx.add(...transfer(vault.publicKey, new PublicKey(to), units, coin, payer.publicKey));
  tx.sign(payer, vault);
  return {
    raw: tx.serialize().toString('base64'),
    signature: bs58.encode(tx.signature!),
    lastValidBlockHeight,
  };
}

export type Landed = 'yes' | 'failed' | 'expired' | 'not yet';

/** Whether a sent payment is on the chain. 'expired' means it never can be. */
export async function landed(chain: Connection, signature: string, lastValidBlockHeight: number): Promise<Landed> {
  // The height comes first. If it's past the limit now, the lookup after it is final.
  const height = await chain.getBlockHeight('finalized');
  const { value } = await chain.getSignatureStatuses([signature], { searchTransactionHistory: true });
  const status = value[0];
  if (status?.err) return 'failed';
  if (status && status.confirmationStatus !== 'processed') return 'yes';
  return height > lastValidBlockHeight ? 'expired' : 'not yet';
}

export const send = (chain: Connection, raw: string) =>
  chain.sendRawTransaction(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)), { maxRetries: 3 });

/** Fees are tiny, but opening a winner's first USDC account costs about 0.002 SOL. */
export async function canPayFees(chain: Connection, payer: PublicKey) {
  if ((await chain.getBalance(payer)) >= 10_000_000) return true;
  console.error(`No payments made: send devnet SOL to ${payer.toBase58()} for the fees (faucet.solana.com).`);
  return false;
}
