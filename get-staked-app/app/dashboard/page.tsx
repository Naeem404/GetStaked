import type { Metadata } from "next"
import { Dashboard } from "@/components/app/dashboard"

export const metadata: Metadata = {
  title: "Your streak, Get Staked",
  description: "Your streak, and what still needs a photo today.",
}

export default function DashboardPage() {
  return <Dashboard />
}
