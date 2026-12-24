# Get Staked — Web App

The Next.js web app for Get Staked at [getstaked.ca](https://getstaked.ca): the landing page, log in, and the signed-in pages (your streak, pools and the leaderboard). Joining is free, and players never pay or lose money. Photos, friends, private pools, sponsors and deleting an account are only in the phone app. It also hosts the `.well-known` routes for **iOS Universal Links** and **Android App Links**.

> **Back to root:** [../README.md](../README.md)

---

## Quick Start

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:3000` (Turbopack dev server).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript 5.7 |
| **Styling** | Tailwind CSS 3 + tailwindcss-animate |
| **UI Components** | shadcn/ui (40+ Radix-based primitives) |
| **Icons** | Lucide React |
| **Charts** | Recharts 2.15 |
| **Auth** | Supabase SSR (`@supabase/ssr`) |
| **Forms** | React Hook Form + Zod validation |
| **Fonts** | Sofia Sans + Sofia Sans Extra Condensed via `next/font` (`components/landing/fonts.ts`) |
| **Look** | Drawn SVGs and CSS modules, in the colours the mobile app uses |

---

## Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Landing page. `/?pool=ID`, the link sponsors share, opens that pool |
| `/auth` | `app/auth/page.tsx` | Log in, sign up and password reset. `next` brings people back to `/pools` or a pool |
| `/dashboard` | `app/dashboard/page.tsx` | Your streak, the month, and today's habits |
| `/pools` | `app/pools/page.tsx` | Public pools you can join, and the ones you're in |
| `/pool/[id]` | `app/pool/[id]/page.tsx` | One pool: what counts, your days, and who's ahead. Private and sponsored pools say to open the app |
| `/leaderboard` | `app/leaderboard/page.tsx` | The longest streaks |
| `/privacy`, `/terms`, `/support` | `app/*/page.tsx` | The phone app opens these too. The support address is in `lib/contact.ts` |
| `/.well-known/apple-app-site-association` | `app/.well-known/...` | iOS Universal Links for Phantom wallet |
| `/.well-known/assetlinks.json` | `app/.well-known/...` | Android App Links for Phantom wallet |

---

## Components

| Folder | What's in it |
|--------|--------------|
| `components/app/` | The signed-in pages. `shell.tsx` is the header they share, and `app.module.css` styles them all |
| `components/landing/` | The landing page and its scroll animations. `drawings/` has the pictures every page uses |
| `components/auth/` | The log in and sign up form |

The other files directly in `components/` (`hero.tsx`, `live-pools.tsx` and so on) are the old landing page. Nothing uses them.

### shadcn/ui Library (`components/ui/`)

Full component library: accordion, alert, avatar, badge, button, calendar, card, carousel, chart, checkbox, collapsible, command, context-menu, dialog, drawer, dropdown-menu, form, hover-card, input, input-otp, label, menubar, navigation-menu, pagination, popover, progress, radio-group, resizable, scroll-area, select, separator, and more.

---

## Hooks

| Hook | File | Description |
|------|------|-------------|
| **use-load** | `hooks/use-load.ts` | Loads a page's data, with a retry |
| **use-speech** | `hooks/use-speech.ts` | Reads the coach's lines in the browser's voice |
| **use-mobile** | `hooks/use-mobile.tsx` | Responsive breakpoint detection |
| **use-toast** | `hooks/use-toast.ts` | Toast notification state |

---

## Lib

| File | Description |
|------|-------------|
| `lib/supabase.ts` | Supabase browser client via `@supabase/ssr` `createBrowserClient` |
| `lib/auth-context.tsx` | `AuthProvider` + `useAuth` for web session management |
| `lib/today.ts` | Everything the streak page shows |
| `lib/pools.ts` | Loading and joining public pools |
| `lib/leaders.ts` | The leaderboard, ranked by longest streak |
| `lib/habits.ts`, `lib/days.ts`, `lib/coach-lines.ts` | Wording, drawings and dates. Keep them in step with the mobile app |
| `lib/database.types.ts` | Auto-generated TypeScript types from Supabase schema |
| `lib/utils.ts` | Utility functions (`cn` class merger, etc.) |

---

## Configuration

### Supabase

Update `lib/supabase.ts` with your project credentials:

```typescript
export const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_YOUR_KEY';
```

### Deployment

The app is deployed to **Vercel** with a custom domain:

| Environment | URL |
|-------------|-----|
| Production | [getstaked.ca](https://getstaked.ca) |
| Preview | [get-staked.vercel.app](https://get-staked.vercel.app) |

---

## Scripts

```bash
npm run dev        # Start dev server (Turbopack)
npm run build      # Production build
npm run start      # Start production server
npm run lint       # Run ESLint
```
