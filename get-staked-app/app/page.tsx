import type { Metadata } from "next"
import { LandingPage } from "@/components/landing/landing-page"

export const metadata: Metadata = {
  title: "Get Staked: Pics or it didn’t happen",
  description:
    "Build a daily streak with photo proof. It’s free to join, and when you reach the goal, a sponsor pays you in SOL.",
}

export default function Home() {
  return <LandingPage />
}
