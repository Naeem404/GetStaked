import type { Metadata } from "next"
import { AuthForm, type AuthMode } from "@/components/auth/auth-form"

export const metadata: Metadata = {
  title: "Log in, Get Staked",
  description: "Log in and keep your streak going.",
}

const MODES: Record<string, AuthMode> = { signup: "up", forgot: "forgot", reset: "reset" }

export default async function AuthPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { mode, next } = await searchParams
  // Only pages people can be sent to a link for, so nobody can be sent to another site.
  const page = /^\/pools?(\/[\w-]+)?$/.test(String(next)) ? String(next) : "/dashboard"
  return <AuthForm initialMode={MODES[String(mode)] ?? "in"} next={page} />
}
