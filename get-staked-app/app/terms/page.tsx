import type { Metadata } from "next"
import Link from "next/link"
import { EmailUs, LegalPage, Part } from "@/components/legal/legal-page"

export const metadata: Metadata = {
  title: "Terms, Get Staked",
  description: "The rules for using Get Staked, taking photos, winning rewards and sponsoring a challenge.",
}

export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      title="Terms"
      updated="24 December 2026"
      lead="These are the rules for using Get Staked. By creating an account, you agree to them."
    >
      <Part title="Your account">
        <p>
          You must be 18 or older. Use one account, keep your password to yourself, and don’t pretend to be someone
          else.
        </p>
      </Part>

      <Part title="It’s free to play">
        <p>
          You never pay to join a pool, and you never lose money for missing a day. If anyone asks you to pay to join,
          it isn’t us.
        </p>
      </Part>

      <Part title="Your photos">
        <ul>
          <li>Take them yourself, on the day, doing the habit.</li>
          <li>You can send three photos a day for each pool.</li>
          <li>Ask before you put other people in them, and never include children.</li>
          <li>Nothing illegal, sexual, violent or hateful.</li>
          <li>No old photos, edited photos, AI pictures or pictures of a screen.</li>
        </ul>
        <p>
          Your photos stay yours. You let us store them, check them and show them to the person asked to decide on one.
          If you turn on “Let the sponsor use my photos”, you also let that pool’s sponsor use your approved photos from
          it to promote the challenge and their brand.
        </p>
      </Part>

      <Part title="How photos are checked">
        <p>
          An AI looks first, and a person decides when it isn’t sure. Both can get it wrong. A photo that isn’t approved
          doesn’t count for your streak or a reward.
        </p>
        <EmailUs>If you think we got it wrong, tell us:</EmailUs>
      </Part>

      <Part title="Rewards">
        <ul>
          <li>Some pools have a sponsor, who puts up the reward before the pool opens. The rest have no reward.</li>
          <li>To get it, you need an approved photo for every day of the challenge.</li>
          <li>You need a Solana wallet to receive it. Check the address: payments can’t be reversed.</li>
          <li>
            <strong>Right now, rewards are test coins with no real value.</strong> You can’t sell them or swap them for
            money.
          </li>
          <li>If rewards ever have real value, any tax on them is yours to pay.</li>
        </ul>
      </Part>

      <Part title="Sponsoring a challenge">
        <ul>
          <li>You put up the whole reward before the challenge opens.</li>
          <li>You can take back the part for empty spots once joining closes, and anything unwon when it ends.</li>
          <li>You can’t change the rules or the reward once it opens, and you don’t judge photos.</li>
          <li>
            Only use photos from players who said you can, only to promote the challenge and your brand. Don’t sell
            them, make fun of anyone in them, or suggest that person endorses you.
          </li>
          <li>Challenges must be safe, legal and possible for an ordinary person.</li>
        </ul>
      </Part>

      <Part title="Look after yourself">
        <p>
          Get Staked isn’t medical advice. Talk to a doctor before a new exercise or eating habit if you’re unsure, and
          stop if something hurts. A missed day is only a dark square.
        </p>
      </Part>

      <Part title="Cheating and misuse">
        <p>
          Don’t fake photos, run several accounts, bother other players, or try to break the app. If you do, we can turn
          down your photos, hold back a reward, remove you from a pool or close your account.
        </p>
      </Part>

      <Part title="If things go wrong">
        <p>
          We do our best, but Get Staked is still being built. It can have mistakes, and it can be unavailable. As far
          as the law allows, we provide it as it is, and we aren’t responsible for losses that come from using it.
          Nothing here takes away rights the law gives you.
        </p>
      </Part>

      <Part title="Leaving, and changes">
        <p>
          You can delete your account whenever you like. If we change these terms in a way that matters, we’ll let you
          know before it takes effect. Our <Link href="/privacy">Privacy page</Link> says what we keep about you.
        </p>
        <EmailUs>Questions? Write to</EmailUs>
      </Part>
    </LegalPage>
  )
}
