import type { Metadata } from "next"
import { Pools } from "@/components/app/pools"

export const metadata: Metadata = {
  title: "Pools, Get Staked",
  description: "Pick a habit and join a pool. It’s free, and missing a day costs you nothing.",
}

export default function PoolsPage() {
  return <Pools />
}
