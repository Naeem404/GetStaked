import type { Metadata } from "next"
import Link from "next/link"
import { EmailUs, LegalPage, Part } from "@/components/legal/legal-page"
import { SUPPORT_EMAIL } from "@/lib/contact"

export const metadata: Metadata = {
  title: "Support, Get Staked",
  description: "Answers to the questions people ask most, and how to reach us.",
}

export default function SupportPage() {
  return (
    <LegalPage
      path="/support"
      title="Need a hand?"
      lead={SUPPORT_EMAIL ? "Try these first. If they don’t help, write to us." : "The things people ask most."}
    >
      <Part title="Photos">
        <h3>My photo was turned down.</h3>
        <p>
          Check what the pool asks for and take another one. You get three photos a day for each pool.
        </p>
        <h3>It says it’s waiting.</h3>
        <p>The AI couldn’t tell, so a person has been asked. If they say yes, it counts for the day you took it.</p>
      </Part>
      <Part title="Your account">
        <h3>I forgot my password.</h3>
        <p>
          <Link href="/auth?mode=forgot">Ask for a link</Link> to set a new one.
        </p>
        <h3>I want to delete my account.</h3>
        <p>In the app, open Settings, then “Delete my account”. It removes everything straight away.</p>
        <EmailUs>If you don’t have the app any more, email us from the address on your account:</EmailUs>
      </Part>
      <Part title="Rewards">
        <h3>Is it real money?</h3>
        <p>Not yet. Rewards are test coins for now, with no real value.</p>
        <h3>Where’s my reward?</h3>
        <p>Connect a Phantom wallet in the app. We need somewhere to send it.</p>
      </Part>
      {!!SUPPORT_EMAIL && (
        <Part title="Still stuck?">
          <EmailUs>Email us at</EmailUs>
        </Part>
      )}
    </LegalPage>
  )
}
