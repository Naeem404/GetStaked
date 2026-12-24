# Get Staked: mobile app

One photo a day. Players pick a habit, take a photo of it, and an AI checks the photo. Joining is always free.
Sponsors can put up prizes for people who finish a challenge.

The app is built with Expo SDK 54, React Native 0.81 and Expo Router 6. See the [main README](../README.md)
for the rest of the repo.

## Run it

```bash
npm install
npx expo start --web        # a quick look in the browser
npx expo run:android        # on a phone, or use run:ios
```

Use a development build on a phone, not Expo Go. Phantom needs native code that Expo Go doesn't have.
Rebuild it whenever a native package is added.

## Where things are

| Folder | What's in it |
|--------|--------------|
| `app/` | One file per screen. `home.tsx` holds the Friends, Pools, camera, Streak and You tabs |
| `app/setup/` | Habits, coach and camera, right after signing up |
| `app/settings/`, `app/wallet.tsx`, `app/won/` | Account, wallet and rewards |
| `app/sponsor/` | Setting up a challenge, paying for it, and following it |
| `components/drawings/` | The illustrations, as SVG |
| `components/kit/` | Buttons, fields, type and page layout |
| `components/home/`, `components/sponsor/`, `components/wallet/` | Parts of those screens |
| `lib/` | Everything that talks to Supabase. `today.tsx` tracks today's photo and `vault.ts` asks the vault for things |
| `constants/design.ts` | Colours and fonts |
| `supabase/migrations/` | Database changes, in order |
| `supabase/functions/` | Edge Functions |

Files ending in `.native.tsx` or `.native.ts` are used on phones. The ones beside them without it are for the browser.

## Database

In the Supabase SQL editor:

1. Run `SETUP-DATABASE.sql` for a new project.
2. Run every file in `supabase/migrations/`, oldest first.
3. If you want sample pools, run `SEED-DEMO-DATA.sql`.

The other `.sql` files in this folder are older changes, kept for reference.

## Edge Functions

```bash
npx supabase login
npx supabase functions deploy verify-proof wallet-balance voice-coach delete-account vault --project-ref YOUR_PROJECT
```

| Function | What it does |
|----------|--------------|
| `verify-proof` | Asks Gemini about a photo. If the check fails or isn't sure, the photo waits for a person |
| `voice-coach` | Speaks the coach's line with ElevenLabs |
| `wallet-balance` | Reads a devnet balance |
| `delete-account` | Deletes a player's photos, data and login |
| `vault` | Holds sponsors' prizes on devnet, pays winners and gives back what wasn't won |

| Secret | Needed | Used for |
|--------|--------|----------|
| `GEMINI_API_KEY` | Yes | Checking photos. Without it, every photo waits for a person |
| `VAULT_SECRET` | For sponsors | At least 32 random characters. Every vault address is made from it |
| `ELEVENLABS_API_KEY` | No | The coach's voice. Without it, the phone's own voice is used |
| `GEMINI_MODEL` | No | Which Gemini model to use |
| `SOLANA_RPC_URL` | No | A devnet RPC address. Anything else is ignored |

Also add `getstaked://**` to the allowed redirect URLs in Supabase, so emailed links open the app.

## The vault

- **Devnet only.** Every transaction is checked against devnet before it's signed.
- **The server holds the money.** It isn't an on-chain program. Whoever has `VAULT_SECRET` can move every prize, so it
  needs a security review before it goes anywhere near real money.
- **Keep a safe copy of `VAULT_SECRET`, and never change it while a vault holds money.** Without it, that money is gone.
  Never put it in the app or this repo.
- **Fees need devnet SOL.** The function's log prints the address that pays them ("Vault fees are paid from …").
  Send it some from [faucet.solana.com](https://faucet.solana.com).

## Settings in the code

- Supabase address and publishable key: `lib/supabase.ts`
- Phantom app ID: `lib/wallet.ts`
- Support email, shown on the Help screen once it's set: `app/settings/help.tsx`
