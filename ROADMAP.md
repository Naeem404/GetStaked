# GetStaked — Plan of Action

Status snapshot: `get-staked/` is now a fully functional web app wired to the
Supabase backend (auth, pools, proofs + AI verification, stats, leaderboards,
friends, demo wallet, AI coach). **The Supabase project is currently offline**
(paused or deleted — the host does not resolve in DNS). Everything below is
ordered so the product becomes real-money-ready.

---

## Phase 0 — Bring the backend back online (BLOCKER)

Without this nothing works at runtime.

1. **Restore the Supabase project** — sign in to supabase.com, find project
   `cpkcskwkoafopqfnznkd`, click *Restore* if paused (free tier pauses after
   ~7 days idle). If deleted, create a new project and update the URL + key in
   `get-staked/src/lib/supabase.ts`, `get-staked-app/lib/supabase.ts`, and
   `get-staked-mobile/lib/supabase.ts`.
2. **Run the schema** — in the SQL editor: `get-staked-mobile/SETUP-DATABASE.sql`,
   then `supabase-migrations.sql`, `supabase-migration-v11.sql`,
   `supabase-migration-streak-fix.sql`, `supabase-migration-proof-reviews.sql`,
   `fix-rls-recursion.sql`, then `get-staked/supabase-migration-web.sql`
   (adds `get_platform_stats()` for the public landing page).
3. **Create the `proof-images` storage bucket** (public read, user-scoped write
   — policy included in SETUP-DATABASE.sql).
4. **Deploy edge functions** (`supabase functions deploy`):
   `verify-proof`, `voice-coach`, `wallet-balance`, `confirm-email`.
5. **Set edge function secrets**: `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`.
6. **Auth config**: add `http://localhost:3000/**` and the production domain to
   Redirect URLs; point email confirmation at `/auth/confirmed` (see below).
7. **Env vars on Vercel**: `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Phase 1 — Close the money loop (the core promise)

Today users can stake and lose, but **nobody ever wins** — nothing settles
pools or pays out. This is the single most important missing piece.

1. **Daily settlement cron** (pg_cron or scheduled edge function):
   - Each night: mark `pool_members` `failed` if `last_proof_date` < today
     (respecting `frequency`), which forfeits their stake to the pot.
   - At `ends_at`: set pool `settling` → mark surviving members `completed`,
     split `pot_size` evenly, call `creditDemo(..., 'winnings')` per winner,
     write `winnings_claim` transactions, set `total_pools_won`/`total_sol_earned`.
   - Edge cases: everyone fails (refund? house wins? — decide and document),
     pool never reached 2 players (cancel + refund stake).
2. **Win celebration screen** — port `congratulations.tsx` from mobile.
3. **Withdraw/leave pool** with stake forfeit confirmation.
4. **Private pool invites** — accept-invite UI (`accept_pool_invite` RPC exists),
   invite-code join box on the pools page, deep links (`/pools/[id]?invite=CODE`).
5. **Friend review routing** — proofs the AI flags (30–70% confidence) need a
   UI where friends approve/reject (`proof-reviews` screen exists on mobile).
6. **Auth completion**: `/auth/confirmed` landing page, password reset flow,
   avatar upload to storage.

## Phase 2 — Real money (replace demo SOL)

1. Phantom/Solana wallet adapter on web (`@solana/wallet-adapter-react`).
2. Escrow design decision: (a) simplest — a treasury wallet + server records
   stakes, or (b) trustless — an Anchor program holding pool pots. Start with
   (a) on devnet; (b) is a Phase 3 hardening step (audits, rent, edge cases).
3. `wallet-balance` + `record_sol_transaction` already exist — wire deposits,
   map `stake_tx_signature` (column exists) to real tx hashes.
4. Legal/compliance review — real-money skill contests have jurisdiction rules
   (consider USDC for stability and a fiat onramp like MoonPay/Coinbase Pay).

## Phase 3 — Retention & hardening

1. **Notifications** — the biggest retention lever and currently absent:
   web push (PWA) / email at streak-risk time, "someone failed" pot pings,
   proof-approved confirmations. Edge function + pg_cron + Resend/Loops.
2. **Anti-cheat** — perceptual-hash duplicate photo detection, same-day reuse
   checks, optional video proofs, appeal flow when AI wrongly rejects
   (a false rejection that costs money is a rage-quit event — needs a
   human-review path with a stake-freeze).
3. **Rate limiting** on proof submissions and friend requests.
4. Observability: Sentry + PostHog (funnel: signup → first stake → first proof
   → day-7 retention).
5. PWA install prompt, pull-to-refresh, offline shell.

## Market gaps & positioning

Competitors: **Forfeit** (iOS, solo forfeits + AI verify — closest),
**StickK** (referee-verified contracts, web), **Beeminder** (self-quantified),
**StepBet/DietBet** (fitness-only pots), **Pact** (dead — cautionary tale: it
died when payouts exceeded revenue).

Where GetStaked can win:

- **Social pools + AI verification + money** — nobody combines all three.
  Forfeit is single-player; StepBet is steps-only. Friend-vs-friend stakes
  with visible leaderboards is the differentiator — lean into "bet your
  friends" as the primary loop, not solo habit tracking.
- **Crypto is a marketing hook, not a UX requirement.** Most users don't
  have SOL. Keep demo SOL as "practice mode" and add fiat/USDC staking —
  don't let wallet setup block first-run.
- **Trust is the product.** Publish verification reasoning, show the pot
  balance publicly, make settlement instant and transparent. Pact died on
  trust; transparency is the moat.
- **Revenue**: 3–5% rake on settled pots (StepBet model), premium coach
  personas, sponsored pools (gym brands, run clubs). Avoid ads — they
  cheapen the stakes.

## UX recommendations

- **First-win fast**: new-user starter pool (0.1 SOL, 3 days, easy habit) so
  day-one users experience the full stake→prove→win loop immediately.
- **Deadline clarity**: always-visible countdown to proof cutoff; timezone
  handling is ambiguous right now (server vs local midnight — pick UTC or
  per-user and document it).
- **Desktop layouts**: everything is mobile-width today; at minimum a
  centered `max-w-md` shell reads fine, but pools/stats could use 2-col
  grids on `md+`.
- **Optimistic proof submission**: show "verifying" instantly (done) plus a
  retry-safe pending state if the user navigates away.
- **Coach restraint**: messages on demand (done) — don't auto-speak; add a
  subtle "coach has a message" dot only when there's real trigger context.
- **Accessibility**: bump `--text-muted` up a notch for body copy, label the
  camera capture button, keyboard-focus rings are already in globals.
- **Empty states teach**: pools empty state should explain what staking is,
  not just show a trophy icon.
- **Proof quality coaching**: after one rejection, show example good/bad
  photos for that habit type — cuts repeat rejection churn.

## Suggested sequencing

| Week | Deliverable |
|------|-------------|
| 1 | Phase 0 — backend live, real signups possible, web deployed to getstaked.ca |
| 2 | Phase 1 settlement cron + payouts (demo SOL) — the loop actually closes |
| 3 | Invites, friend review, notifications (streak-risk pings) |
| 4 | Soft launch with demo stakes + waitlist for real SOL |
| 5–8 | Phase 2 real-money on devnet → audit path → mainnet beta |
