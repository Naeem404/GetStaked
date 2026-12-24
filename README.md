<p align="center">
  <img src="get-staked-mobile/assets/images/icon.png" alt="Get Staked Logo" width="120" />
</p>

<h1 align="center">Get Staked — Accountability Meets Crypto</h1>

<p align="center">
  <strong>Join free. Build your streak. AI verifies your proof. Sponsors fund the SOL rewards.</strong>
</p>

<p align="center">
  <a href="https://getstaked.ca">Website</a> &bull;
  <a href="#features">Features</a> &bull;
  <a href="#tech-stack">Tech Stack</a> &bull;
  <a href="#project-structure">Project Structure</a> &bull;
  <a href="#setup--installation">Setup</a> &bull;
  <a href="#architecture">Architecture</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Solana-Powered-9945FF?style=flat&logo=solana&logoColor=white" alt="Solana" />
  <img src="https://img.shields.io/badge/Expo-SDK_54-000020?style=flat&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Supabase-Backend-3FCF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Gemini_AI-Vision-4285F4?style=flat&logo=google&logoColor=white" alt="Gemini" />
  <img src="https://img.shields.io/badge/License-CC0_1.0-lightgrey?style=flat" alt="License" />
</p>

---

Get Staked is a mobile-first accountability app where users build daily habits, join challenge pools with friends, and submit photo proof verified by **Google Gemini AI**. An **AI voice coach** powered by ElevenLabs keeps you motivated.

**How the money works.** Users join a pool without paying or staking money. They submit proof and build their streaks as before. At the end, the app awards a fixed amount of SOL from a sponsor's budget to users who meet the stated goal. Users who do not complete the challenge lose no money, and no one's entry money funds another person's reward.

**Solana's role.** Solana is used to distribute the sponsor's rewards transparently, so payouts can be checked on-chain. AI verification, friend reviews, streaks and leaderboards all stay. On-chain completion badges could be added later.

> **Status:** the mobile app uses this model, on Solana's devnet only. No real money moves until the vault has had a security review. The older web app and some table and column names still say "stake", "pot" or "deposit".

Think **Snapchat streaks** meets **GitHub contribution graphs** meets **crypto wallet**.

---

## Features

- **Free to Join** — Nobody pays to enter a pool, and nobody loses anything for missing a day.
- **One Photo a Day** — Take a photo, watch the AI check it, and today's square turns green.
- **AI Photo Check** — Google Gemini looks for the habit in the photo. If it isn't sure, or the check fails, a pool mate or friend decides.
- **Streak Calendar** — One square per day, with every past photo behind it.
- **Pools and Friends** — Join public pools, start private ones, add friends and nudge them.
- **Coach** — Drill Sergeant, Hype Beast or Gentle Guide, spoken by ElevenLabs or the phone's own voice.
- **Sponsored Challenges** — A sponsor sets a challenge and puts up a prize for every spot, so everyone who finishes gets paid. Empty spots and unwon prizes go back to the sponsor.
- **Photos Stay Private** — Sponsors only see photos from players who said yes. The database enforces it.
- **Pre-Seeded Pools** — 12 ready-made pools across fitness, health, education, wellness, productivity and creative categories.

---

## Tech Stack

### Mobile App (`get-staked-mobile/`)

| Layer | Technology |
|-------|-----------|
| **Framework** | React Native 0.81 via Expo SDK 54 (New Architecture) |
| **Router** | Expo Router 6 (file-based routing) |
| **Language** | TypeScript 5.9 |
| **Styling** | React Native StyleSheet + react-native-svg drawings |
| **Auth** | Supabase Auth (email/password) |
| **Database** | Supabase (PostgreSQL + Row Level Security) |
| **Wallet** | Phantom React Native SDK 1.0 + @solana/web3.js |
| **Camera** | expo-camera |
| **Audio** | expo-audio + expo-speech (coach's voice) |
| **Animations** | react-native-reanimated 4 |
| **Storage** | Supabase Storage (proof images) |

### Web App (`get-staked-app/`)

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript 5.7 |
| **Styling** | Tailwind CSS 3 + tailwindcss-animate |
| **UI Components** | shadcn/ui (Radix primitives) |
| **Icons** | Lucide React |
| **Charts** | Recharts |
| **Auth** | Supabase SSR |
| **Forms** | React Hook Form + Zod validation |

### Landing Page (`get-staked-site/`)

| Layer | Technology |
|-------|-----------|
| **Generator** | Eleventy (11ty) |
| **Hosting** | Netlify |
| **Style** | Vanilla CSS (custom dark theme, glassmorphism) |

### Backend & Infrastructure

| Layer | Technology |
|-------|-----------|
| **Database** | Supabase PostgreSQL with RLS on all tables |
| **Edge Functions** | Supabase Edge Functions (Deno runtime) |
| **AI Vision** | Google Gemini (photo check) |
| **Voice TTS** | ElevenLabs API (coach audio) |
| **Blockchain** | Solana devnet (sponsors' prizes in SOL or USDC, Phantom wallet) |
| **Domain** | getstaked.ca (Vercel + GoDaddy DNS) |
| **Web Hosting** | Vercel (web app) + Netlify (landing page) |

---

## Project Structure

```
GetStaked/
├── get-staked-mobile/              # React Native / Expo mobile app (primary)
│   ├── app/                        # One file per screen (home, pool, settings, sponsor, ...)
│   ├── components/                 # Drawings, shared controls and parts of screens
│   ├── hooks/                      # Loading data, the coach
│   ├── lib/                        # Everything that talks to Supabase
│   ├── supabase/migrations/        # Database changes, run oldest first
│   ├── supabase/functions/         # verify-proof, voice-coach, vault, delete-account, ...
│   ├── SETUP-DATABASE.sql          # Complete database setup (run once)
│   ├── SEED-DEMO-DATA.sql          # Demo data for testing
│   └── package.json
├── get-staked-app/                 # Next.js web application
│   ├── app/
│   │   ├── page.tsx                # Marketing landing (hero, pools, leaderboard, features)
│   │   ├── auth/page.tsx           # Web authentication
│   │   ├── dashboard/page.tsx      # User dashboard
│   │   ├── pools/page.tsx          # Pool browser
│   │   ├── pool/[id]/page.tsx      # Pool detail (dynamic route)
│   │   ├── leaderboard/page.tsx    # Global leaderboard
│   │   └── .well-known/            # iOS/Android universal links for Phantom
│   ├── components/
│   │   ├── hero.tsx                # Landing hero section
│   │   ├── live-pools.tsx          # Live pool cards with Supabase data
│   │   ├── leaderboard.tsx         # Global leaderboard component
│   │   ├── voice-coach.tsx         # Voice coach showcase section
│   │   ├── streak-heatmap.tsx      # Habit grid visualization
│   │   ├── features.tsx            # Feature cards grid
│   │   └── ui/                     # shadcn/ui component library (40+ components)
│   ├── hooks/
│   │   ├── use-pools.ts            # Pool data fetching
│   │   └── use-leaderboard.ts      # Leaderboard data
│   ├── lib/
│   │   ├── supabase.ts             # Supabase browser + server clients
│   │   └── auth-context.tsx        # Web auth context
│   └── package.json
├── get-staked-site/                # Static landing page
│   ├── src/index.html              # Single-page marketing site
│   ├── .eleventy.js                # 11ty config
│   ├── netlify.toml                # Netlify deploy config
│   └── package.json
├── design-reference/               # UI/UX design reference (not part of runtime code)
├── UI_UX_PROMPT.md                 # Comprehensive UI/UX design system documentation
├── LICENSE                         # CC0 1.0 Universal
└── README.md
```

---

## Prerequisites

- **Node.js 18+** (tested with 22.x)
- **npm** or **pnpm**
- **Expo CLI** — `npx expo` (included with Expo SDK 54)
- A development build on a phone or emulator (Phantom doesn't run in Expo Go)
- **Supabase account** — [supabase.com](https://supabase.com) (free tier works)
- **Phantom wallet** — [phantom.app](https://phantom.app) (mobile app for wallet connection)

### API Keys

| Key | Source | Used For |
|-----|--------|----------|
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) | Checking photos |
| `ELEVENLABS_API_KEY` | [ElevenLabs](https://elevenlabs.io) | Voice coach text-to-speech audio |
| `SOLANA_RPC_URL` *(optional)* | [Helius](https://helius.dev) / [QuickNode](https://quicknode.com) | Custom devnet RPC endpoint |
| `VAULT_SECRET` | 32 or more random characters you make yourself | Sponsors' vaults. Keep a safe copy, and never commit it |

---

## Setup & Installation

### 1. Clone the repository

```bash
git clone https://github.com/Naeem404/GetStaked.git
cd GetStaked
```

### 2. Supabase database setup

1. Create a Supabase project at [supabase.com/dashboard](https://supabase.com/dashboard)
2. Open the SQL Editor and run `get-staked-mobile/SETUP-DATABASE.sql` — this creates all tables, columns, RLS policies, RPC functions, triggers, and indexes in one idempotent script
3. Run each file in `get-staked-mobile/supabase/migrations/`, oldest first. They are safe to run twice
4. *(Optional)* Run `get-staked-mobile/SEED-DEMO-DATA.sql` to populate demo pools and test data

### 3. Set Supabase secrets

In your Supabase dashboard → Project Settings → Edge Functions → Secrets:

```
GEMINI_API_KEY=your-gemini-api-key
ELEVENLABS_API_KEY=your-elevenlabs-api-key
VAULT_SECRET=32-or-more-random-characters
SOLANA_RPC_URL=https://api.devnet.solana.com   # optional, devnet only
GEMINI_MODEL=gemini-3.6-flash   # optional, for when Google retires a model
```

### 4. Mobile app setup

```bash
cd get-staked-mobile
npm install
```

The Supabase URL and publishable key are already configured in `lib/supabase.ts`. If using your own Supabase project, update these values.

### 5. Start the mobile app

```bash
npx expo start
```

Press `w` for a preview in the browser. For a phone, make a development build with `npx expo run:android` or `npx expo run:ios`. The [mobile README](get-staked-mobile/README.md) covers the Edge Functions and the vault.

### 6. Web app setup *(optional)*

```bash
cd get-staked-app
npm install
npm run dev
```

The web app will be available at `http://localhost:3000`.

### 7. Landing page setup *(optional)*

```bash
cd get-staked-site
npm install
npx @11ty/eleventy --serve
```

---

## Database Schema

All tables have **Row Level Security (RLS)** enabled.

| Table | Description |
|-------|------------|
| `profiles` | User profiles — display name, username, avatar, wallet address, streak, SOL earned |
| `pools` | Habit pools — name, emoji, category, stake amount, duration, frequency, max/current players, status |
| `pool_members` | Pool membership — user, pool, status (active/failed/completed), current streak, join date |
| `proofs` | Proof submissions — user, pool, image URL, status (pending/approved/rejected/needs_review), AI confidence + reasoning |
| `proof_reviews` | Friend reviews for uncertain proofs — reviewer assignment, verdict, AI context |
| `daily_habits` | Daily habit tracking — user, date, proof count (powers the habit grid) |
| `activity_log` | Activity feed — user actions with metadata |
| `transactions` | SOL transactions — type (deposit/refund/claim/penalty), amount, tx signature, status |
| `coach_messages` | AI coach messages — persona, trigger context, message text, audio flag |
| `friendships` | Friend relationships — requester, addressee, status (pending/accepted) |
| `pool_invites` | Pool invitations — pool, inviter, invitee, status |
| `challenges` | Sponsored challenges — rule, prize, spots, vault address. Players can't read it |
| `vault_payments` | Every payment out of a vault. Players can't read it |

### Key RPC Functions

| Function | Description |
|----------|------------|
| `process_proof_verification` | Processes AI verdict — updates proof, increments streak, logs activity |
| `calculate_global_streak` | Calculates and persists user's global streak to profiles |
| `get_global_leaderboard` | Returns ranked users by streak, proofs, and pools |
| `get_pool_leaderboard` | Returns ranked members within a specific pool |
| `record_sol_transaction` | Records SOL transaction + updates pool member and profile balances |
| `accept_pool_invite` | Accepts invite and auto-joins user to pool |
| `update_pool_streak_leader` | Trigger — tracks streak leader per pool |

### Key Triggers

| Trigger | Description |
|---------|------------|
| `handle_pool_member_join` | Auto-increments `current_players` / `pot_size`, activates pool at 2+ players |
| `handle_pool_member_leave` | Decrements counts on fail/withdraw |

---

## Supabase Edge Functions

Serverless functions on the Deno runtime:

### `verify-proof`
Receives a proof id → reads the photo and pool rules from the database → sends the photo to **Gemini** (`GEMINI_MODEL`) with a strict verification prompt → routes to one of three outcomes:
- **Approve** — the AI is at least 70% sure the photo shows the habit
- **Reject** — the AI is at least 70% sure it doesn't
- **Wait for a person** — anything else, including a failed check or a missing key. A pool mate is asked first, then a friend. A photo is never approved because the check failed.

### `voice-coach`
Speaks the coach's line for right now in the player's chosen voice, through **ElevenLabs**. The words come from `voice-coach/lines.ts`, which the app shows too. With no key or no answer, the app uses the phone's own voice.

### `wallet-balance`
Fetches the SOL balance for a given public key using the **Solana JSON-RPC** (`getBalance`). Devnet only: any other RPC URL is ignored.

### `vault`
Holds sponsors' prizes on Solana's **devnet**, pays the winners and gives back what wasn't won. The server holds the keys, so it needs a security review before real money.

### `delete-account`
Deletes a player's photos, data and login when they ask.

### `confirm-email`
Handles email confirmation deep links from Supabase Auth.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Mobile App (Expo)                   │
│              React Native + Expo Router               │
│  Friends · Pools · Camera · Streak · You · Sponsor    │
└─────────────────────┬────────────────────────────────┘
                      │ HTTPS
                      ▼
┌─────────────────────────────────────────────────────┐
│                  Supabase Cloud                      │
│                                                      │
│  ┌──────────────────────────────────────────────┐   │
│  │            PostgreSQL Database                │   │
│  │  profiles · pools · pool_members · proofs    │   │
│  │  transactions · friendships · pool_invites   │   │
│  │  daily_habits · challenges · vault_payments  │   │
│  │  ─────────────────────────────────────────── │   │
│  │  RPC Functions · Triggers · RLS Policies     │   │
│  └──────────────────────────────────────────────┘   │
│                                                      │
│  ┌──────────────────────────────────────────────┐   │
│  │          Edge Functions (Deno)                │   │
│  │  verify-proof ──→ Google Gemini              │   │
│  │  voice-coach  ──→ ElevenLabs                 │   │
│  │  vault · wallet-balance ──→ Solana devnet    │   │
│  │  delete-account                              │   │
│  │  confirm-email                               │   │
│  └──────────────────────────────────────────────┘   │
│                                                      │
│  ┌──────────────────────────────────────────────┐   │
│  │           Supabase Storage                    │   │
│  │           proof-images bucket                 │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
                      │
         ┌────────────┼────────────┐
         ▼            ▼            ▼
   ┌──────────┐ ┌──────────┐ ┌──────────┐
   │  Gemini  │ │ElevenLabs│ │  Solana  │
   │  AI API  │ │  TTS API │ │Blockchain│
   └──────────┘ └──────────┘ └──────────┘
```

---

## How It Works

1. **Connect Wallet** — Sign in with email, then connect your Phantom wallet so you can receive SOL rewards
2. **Join a Pool** — Browse habit pools (fitness, reading, coding, etc.). Joining is free: no deposit, no stake.
3. **Submit Proof** — Take a daily photo. Google Gemini checks it against what the pool asks for. If it isn't sure, a person decides.
4. **Earn Rewards** — Meet the pool's stated goal and receive a fixed amount of SOL from the sponsor's budget. Users who don't complete the challenge lose no money, and no one's entry money funds another person's reward.

---

## Environment Variables

### Mobile App (`get-staked-mobile/lib/supabase.ts`)

The Supabase URL and publishable key are configured directly in the source file. To use your own project:

```typescript
export const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_YOUR_KEY';
```

### Web App (`get-staked-app/.env.production`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Supabase Edge Function Secrets

Set these in Supabase Dashboard → Project Settings → Edge Functions:

```
GEMINI_API_KEY=your-google-ai-studio-key
ELEVENLABS_API_KEY=your-elevenlabs-key
SOLANA_RPC_URL=https://api.devnet.solana.com  # optional, devnet only
```

---

## Deployment

| Component | Platform | URL |
|-----------|----------|-----|
| Mobile App | Expo / EAS Build | `com.getstaked.app` |
| Web App | Vercel | [getstaked.ca](https://getstaked.ca) |
| Landing Page | Netlify | [getstaked-app.netlify.app](https://getstaked-app.netlify.app) |
| Database | Supabase | Managed PostgreSQL |
| Edge Functions | Supabase | Deno runtime |

---

## Resilience

- **AI unavailable** — If the Gemini key is missing, the API errors or the answer is unclear, the photo waits for another person to decide. Nothing is ever approved automatically
- **Wallet not connected** — Everything except receiving rewards works without a wallet. Users can browse pools, view leaderboards, and track streaks
- **Edge Function errors** — RPC calls have direct-insert fallbacks. The wallet-balance function only ever talks to devnet
- **Streak calculation** — Both RPC-based persistence and client-side calculation with `.maybeSingle()` for first-day edge cases

---

## License

This project is licensed under **CC0 1.0 Universal** — see the [LICENSE](LICENSE) file for details.
