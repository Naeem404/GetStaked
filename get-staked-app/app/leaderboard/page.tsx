import type { Metadata } from "next"
import { Leaderboard } from "@/components/app/leaderboard"

export const metadata: Metadata = {
  title: "Leaderboard, Get Staked",
  description: "The longest streaks on Get Staked, proven one photo a day.",
}

export default function LeaderboardPage() {
  return <Leaderboard />
}
