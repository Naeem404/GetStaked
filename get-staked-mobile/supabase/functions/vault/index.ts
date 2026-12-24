// @ts-nocheck: runs on Deno (Supabase Edge Functions), not Node.js
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { PublicKey, type Connection } from 'npm:@solana/web3.js@1.98.4';
import {
  balance,
  canPayFees,
  connect,
  depositFor,
  feePayer,
  fromUnits,
  landed,
  onDevnet,
  send,
  signPayment,
  toUnits,
  vaultOf,
} from './chain.ts';

// Holds sponsors' prizes on Solana's test network, pays winners, and gives back what
// nobody won. The database decides who is owed what. This only carries it out.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Something the person asking can put right. */
class Problem extends Error {
  constructor(public reason: string, public status = 400) {
    super(reason);
  }
}

export interface World {
  db: SupabaseClient;
  chain: Connection;
  secret: string;
  /** How long to wait for Solana before leaving a payment for the next visit. */
  patience?: number;
}

const KNOWN = ['no_wallet', 'too_many', 'pool_closed'];

async function call(db: SupabaseClient, name: string, args = {}) {
  const { data, error } = await db.rpc(name, args);
  if (!error) return data;
  if (KNOWN.includes(error.hint)) throw new Problem(error.hint);
  if (error.code === '42501') throw new Problem('not_yours', 403);
  // Broke one of the rules on the table, such as a prize of 0.
  if (['23514', '22P02', '23502'].includes(error.code)) throw new Problem('bad_challenge');
  throw new Error(`${name}: ${error.message}`);
}

async function mine(world: World, me: string, id: unknown) {
  const { data, error } = await world.db.from('challenges').select('*').eq('id', String(id)).maybeSingle();
  if (error && error.code !== '22P02') throw new Error(error.message);
  if (!data || data.sponsor_id !== me) throw new Problem('not_yours', 403);
  return data;
}

const total = (challenge) => toUnits(challenge.prize, challenge.coin) * BigInt(challenge.spots);

async function create({ db, secret }: World, me: string, body) {
  await feePayer(secret); // Stops here if the secret isn't set, before anything is saved.
  const id = await call(db, 'start_challenge', {
    p_user_id: me,
    p_name: body.name,
    p_category: body.category,
    p_rule: body.rule,
    p_days: body.days,
    p_join_days: body.join_days,
    p_ask_photos: body.ask_photos,
    p_prize: body.prize,
    p_coin: body.coin,
    p_spots: body.spots,
  });
  const vault = (await vaultOf(secret, id)).publicKey.toBase58();
  const { error } = await db.from('challenges').update({ vault_address: vault }).eq('id', id);
  if (error) throw new Error(error.message);
  return { id, vault };
}

async function deposit(world: World, me: string, body) {
  const challenge = await mine(world, me, body.id);
  if (challenge.status !== 'unfunded') throw new Problem('already_funded');
  let from: PublicKey;
  try {
    from = new PublicKey(body.from);
  } catch {
    throw new Problem('bad_address');
  }
  const vault = (await vaultOf(world.secret, challenge.id)).publicKey;
  // Only what's missing, so trying again after a hiccup never pays twice.
  const missing = total(challenge) - (await balance(world.chain, vault, challenge.coin));
  if (missing <= 0n) return { transaction: null };
  return { transaction: await depositFor(world.chain, from, vault, missing, challenge.coin) };
}

async function check(world: World, me: string, body) {
  const challenge = await mine(world, me, body.id);
  if (challenge.status === 'cancelled') throw new Problem('cancelled');
  if (challenge.status === 'funded') return { funded: true };
  const vault = (await vaultOf(world.secret, challenge.id)).publicKey;
  const held = await balance(world.chain, vault, challenge.coin);
  if (held < total(challenge)) return { funded: false, held: fromUnits(held, challenge.coin) };
  return { funded: await call(world.db, 'open_challenge', { p_id: challenge.id }) };
}

async function cancel(world: World, me: string, body) {
  const challenge = await mine(world, me, body.id);
  const vault = (await vaultOf(world.secret, challenge.id)).publicKey;
  const held = await balance(world.chain, vault, challenge.coin);
  const cancelled = await call(world.db, 'cancel_challenge', {
    p_user_id: me,
    p_id: challenge.id,
    p_held: fromUnits(held, challenge.coin),
  });
  await payAll(world);
  return { cancelled };
}

async function takeBack(world: World, me: string, body) {
  await mine(world, me, body.id);
  await call(world.db, 'settle_challenges');
  const amount = await call(world.db, 'take_back', { p_user_id: me, p_pool_id: body.id });
  await payAll(world);
  return { amount: Number(amount) };
}

/** Makes every payment that is due. Safe to run as often as you like, and at the same time. */
export async function payAll(world: World) {
  const due = await call(world.db, 'claim_payments', { p_limit: 5 });
  if (!due.length) return;
  await onDevnet(world.chain);
  const payer = await feePayer(world.secret);
  if (!(await canPayFees(world.chain, payer.publicKey))) return;
  await Promise.all(
    due.map((payment) =>
      payOne(world, payer, payment).catch((err) => console.error(`Payment ${payment.id} has to wait:`, err)),
    ),
  );
}

async function payOne(world: World, payer, payment) {
  const { db, chain, secret, patience = 25_000 } = world;
  let { signature, signed_tx: raw, last_valid_height: height } = payment;

  if (payment.status === 'sending') {
    // An earlier try got this far. Find out what became of it before doing anything else.
    const state = await landed(chain, signature, height);
    if (state === 'yes') return call(db, 'payment_sent', { p_id: payment.id, p_signature: signature });
    if (state === 'expired' || state === 'failed') {
      await call(db, 'payment_expired', { p_id: payment.id, p_signature: signature });
      return; // Signed afresh next time, once this one is safely written off.
    }
  } else {
    const vault = await vaultOf(secret, payment.challenge_id);
    const made = await signPayment(
      chain, vault, payer, payment.to_address, toUnits(payment.amount, payment.coin), payment.coin,
    );
    ({ raw, signature } = made);
    height = made.lastValidBlockHeight;
    // Written down before it's sent. If we stop right after this, the next try finds it.
    const saved = await call(db, 'payment_signed', {
      p_id: payment.id, p_to: payment.to_address, p_signature: signature, p_tx: raw, p_height: height,
    });
    if (!saved) return;
  }

  await send(chain, raw);
  for (const end = Date.now() + patience; Date.now() < end; ) {
    if ((await landed(chain, signature, height)) === 'yes') {
      return call(db, 'payment_sent', { p_id: payment.id, p_signature: signature });
    }
    await new Promise((done) => setTimeout(done, 1500));
  }
}

const ACTIONS = {
  create,
  deposit,
  check,
  cancel,
  back: takeBack,
  // Settles whatever has ended and pays whoever is owed. Anyone's visit can set it off,
  // because it takes nothing from the caller.
  run: async (world: World) => {
    await call(world.db, 'settle_challenges');
    await payAll(world);
    return { done: true };
  },
};

export async function handle(req: Request, world: World): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'Use POST' }, 405);
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const { data, error } = await world.db.auth.getUser(token);
  if (error || !data.user) return reply({ error: 'Log in first' }, 401);

  try {
    const body = await req.json().catch(() => ({}));
    const action = Object.hasOwn(ACTIONS, body.action) ? ACTIONS[body.action] : null;
    if (!action) return reply({ error: 'unknown_action' }, 400);
    return reply(await action(world, data.user.id, body));
  } catch (err) {
    if (err instanceof Problem) return reply({ error: err.reason }, err.status);
    console.error('The vault had a problem:', err);
    return reply({ error: 'failed' }, 500);
  }
}

if (import.meta.main) {
  const world = {
    db: createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false },
    }),
    chain: connect(Deno.env.get('SOLANA_RPC_URL')),
    secret: Deno.env.get('VAULT_SECRET') ?? '',
  };
  if (world.secret) {
    feePayer(world.secret).then((payer) => console.log(`Vault fees are paid from ${payer.publicKey.toBase58()} (devnet)`));
  }
  Deno.serve((req) => handle(req, world));
}
