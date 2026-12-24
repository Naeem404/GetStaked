import type { Metadata } from "next"
import { EmailUs, LegalPage, Part } from "@/components/legal/legal-page"

export const metadata: Metadata = {
  title: "Privacy, Get Staked",
  description: "What Get Staked keeps about you, who can see it, and how to delete it.",
}

export default function PrivacyPage() {
  return (
    <LegalPage
      path="/privacy"
      title="Privacy"
      updated="24 December 2026"
      lead="We keep what it takes to run your streak. We don’t sell it, and we don’t show ads."
    >
      <Part title="What we keep">
        <ul>
          <li>
            <strong>Your account:</strong> email, display name, username and the picture you pick. Your password is
            stored scrambled, so we can’t read it.
          </li>
          <li>
            <strong>Your photos:</strong> each one you send, when you sent it, what the check said about it, and a
            short code made from the picture that lets us spot a photo being used twice.
          </li>
          <li>
            <strong>Your progress:</strong> the pools you join, your squares and your streaks.
          </li>
          <li>
            <strong>Your friends:</strong> who you’re connected to, the requests you turned down, and the invites and
            nudges between you.
          </li>
          <li>
            <strong>Your settings:</strong> your coach, and your time zone, so your day ends at your midnight.
          </li>
          <li>
            <strong>Your wallet address</strong>, if you connect one, and the rewards sent to it.
          </li>
        </ul>
        <p>We don’t ask for your location or your contacts, and there’s no tracking for ads.</p>
      </Part>

      <Part title="Who sees your photos">
        <ul>
          <li>
            <strong>The AI check.</strong> Google’s Gemini looks at each photo to see if it counts.
          </li>
          <li>
            <strong>One other person, sometimes.</strong> If the AI can’t tell, somebody in that pool or one of your
            friends is asked to look and decide. In a public pool, that can be someone you don’t know. If a photo looks
            a lot like an earlier one, they see both, and the earlier one can be another player’s from the same pool.
          </li>
          <li>
            <strong>A sponsor, only if you say so.</strong> “Let the sponsor use my photos” is off in every pool until
            you turn it on. They then see your approved photos from that pool. Turning it off stops them seeing any
            more, but they may already have saved some.
          </li>
        </ul>
        <p>Nobody else in the app can open your photos. Friends and other players see squares.</p>
      </Part>

      <Part title="What other people see">
        <p>
          Your name, username, picture, streaks and number of photos. The leaderboard shows these to anyone, including
          people without an account. Friends can also see whether you’ve posted today. Your email, time zone and wallet
          address aren’t shown to other players.
        </p>
      </Part>

      <Part title="Companies that help us">
        <ul>
          <li>
            <strong>Supabase</strong> stores your account, photos and progress.
          </li>
          <li>
            <strong>Google</strong> runs the AI check. It gets the photo, the pool’s name and what the photo should
            show, but not your name or email. <a href="https://ai.google.dev/gemini-api/terms">Google’s terms</a> say
            what it can do with them.
          </li>
          <li>
            <strong>ElevenLabs</strong> gives the coach a voice. It gets the coach’s line, which can include your streak
            number, and nothing else about you.
          </li>
          <li>
            <strong>Vercel</strong> hosts this website.
          </li>
          <li>
            <strong>Phantom and Solana</strong> are used for rewards. Payments on Solana are public and permanent.
            Anyone can see them, and nobody can delete them, including us.
          </li>
        </ul>
        <p>These companies may store information outside the country you live in.</p>
      </Part>

      <Part title="Cookies">
        <p>This website uses cookies to keep you logged in, and for nothing else.</p>
      </Part>

      <Part title="How long we keep it">
        <p>
          Until you delete your account. That removes your photos, squares, streaks, friends and login. We keep a record
          of rewards already paid, without your name on it, and Solana keeps its own. Backups may hold a copy for a
          short time.
        </p>
      </Part>

      <Part title="Deleting your account">
        <p>
          In the Get Staked app, open Settings, then “Delete my account”. It happens straight away and can’t be undone.
        </p>
        <EmailUs>Don’t have the app any more? Email us from the address on your account:</EmailUs>
      </Part>

      <Part title="Your choices">
        <p>
          You can change your name, email, picture and photo sharing in the app. You can also ask us for a copy of what
          we hold about you, ask us to fix it, or complain to the privacy regulator where you live.
        </p>
        <EmailUs>Write to</EmailUs>
      </Part>

      <Part title="Age">
        <p>Get Staked is for people who are 18 or older. If we find an account for someone younger, we delete it.</p>
      </Part>

      <Part title="Changes">
        <p>If we change this page in a way that matters, we’ll let you know before it takes effect.</p>
      </Part>
    </LegalPage>
  )
}
