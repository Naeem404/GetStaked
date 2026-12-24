# Fair play and spam: the plan

## Already in place

- Players can't approve their own photos, edit results or change a streak.
- If the AI fails or isn't sure, a person decides. It never approves by accident.
- Photos only come from the app's camera. There is no upload from the gallery.
- Three photos per pool per day, held by the database (`20261229000000_photo_limits.sql`).
- One nudge per friend per day.

## Step 1: reused photos

Build this first. It catches the easiest cheat.

| Check | Compared with | What happens |
|---|---|---|
| The same file (SHA-256) | Every photo ever sent | Turned down: "This photo has been used before." |
| Nearly the same picture (perceptual hash) | That player's photos, and that pool's | A person decides, and sees both days |

- Runs inside `verify-proof`, before Gemini, so a repeat costs nothing to check.
- Needs one new private table: photo, player, pool, day and the two hashes.
- Near matches go to a person because the same desk or gym honestly looks alike every day.

## Step 2: spam limits

All held by the database or the functions, so changing the app can't get round them.

| What | Limit |
|---|---|
| Photos | 3 per pool per day (done) |
| Files uploaded | 30 a day, 5 MB each |
| AI checks of one photo | 3 |
| Friend requests | 20 a day, and none again to someone who said no |
| Username searches | 60 an hour |
| Private pools started | 5 a day |
| Coach voice clips | 20 a day |
| Sign-ups | Captcha, and Supabase's own limit per address |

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
