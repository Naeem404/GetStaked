import type { Metadata } from "next"
import { AuthForm, type AuthMode } from "@/components/auth/auth-form"

export const metadata: Metadata = {
  title: "Log in, Get Staked",
  description: "Log in and keep your streak going.",
}

const MODES: Record<string, AuthMode> = { signup: "up", reset: "reset" }

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string | string[] }> }) {
  const { mode } = await searchParams
  return <AuthForm initialMode={MODES[String(mode)] ?? "in"} />
}
