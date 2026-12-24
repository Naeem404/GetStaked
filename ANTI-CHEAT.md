# Fair play and spam: the plan

## Already in place

- Players can't approve their own photos, edit results or change a streak.
- If the AI fails or isn't sure, a person decides. It never approves by accident.
- Photos only come from the app's camera. There is no upload from the gallery.
- Three photos per pool per day, held by the database (`20261229000000_photo_limits.sql`).
- One nudge per friend per day.
- Reused photos and spam limits, steps 1 and 2 below (`20261231000000_reused_photos_and_spam.sql`).

## Step 1: reused photos (built)

| Check | Compared with | What happens |
|---|---|---|
| The same file (SHA-256) | Every photo ever sent | Turned down: "This photo has been used before." |
| Nearly the same picture (perceptual hash) | That player's photos, and that pool's | A person decides, and sees both days |

- Runs inside `verify-proof`, before Gemini, so a repeat costs nothing to check.
- The two hashes live in `photo_prints`, which only the server can read.
- In a test with 38 photos, the same photo saved again was 0 to 10 bits apart out of 64, and different
  photos were 20 or more. Up to 10 counts as a near match.
- Heavy cropping gets past it, and so does a new photo of an old photo. Step 3 is for those.
- Near matches go to a person because the same desk or gym honestly looks alike every day.

## Step 2: spam limits (built, except the captcha)

Held by the database or the functions, not by the app. Days and hours are UTC.

| What | Limit |
|---|---|
| Photos | 3 per pool per day (done) |
| Files uploaded | 30 a day, 5 MB each |
| AI checks of one photo | 3 |
| Friend requests | 20 a day, and none again to someone who said no |
| Username searches | 60 an hour |
| Private pools started | 5 a day |
| Coach voice clips | 20 a day |
| Sign-ups | Captcha (not built: needs a Cloudflare Turnstile key), and Supabase's own limit per address |

The search limit covers the app's search. Names and pictures can still be read one table at a time
through Supabase, because pools and the leaderboard show them. Wallets and time zones can't, once
`20261230000000_private_profiles.sql` is in.

## Step 3: fake photos

- Anything the AI flags as a screen, a stock picture or AI-made goes to a person, even if it matches.
- Opening the camera gets a one-time code from the server. A photo without a fresh code isn't taken,
  so a script can't send saved pictures.
- A time zone can change once a day, so nobody can move the clock to win back a missed day.

## Step 4: fair decisions

- One "Ask a person" a day, for when the AI turns down a real photo.
- In a pool with a prize, two people who aren't the player's friends decide.
- Report and block, for photos and for players. The app stores expect this too.

## Before any real money

- One wallet per account, and one account per wallet.
- Google Play Integrity and Apple App Attest, which prove a photo came from the real app.
- A day's wait before a prize is paid, with a page where we can check and hold it.
- The vault's security review.
