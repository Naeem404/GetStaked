import type { Metadata } from "next"
import { PoolPage } from "@/components/app/pool"

export const metadata: Metadata = {
  title: "Pool, Get Staked",
  description: "One photo a day, checked by AI. It’s free to join, and missing a day costs you nothing.",
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // A new key starts afresh when a link leads from one pool to another.
  return <PoolPage key={id} id={id} />
}
