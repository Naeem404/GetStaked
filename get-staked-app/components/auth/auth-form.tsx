"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { landingFonts } from "@/components/landing/fonts"
import { useAuth } from "@/lib/auth-context"
import { supabase } from "@/lib/supabase"
import { AuthFilm, type AuthFilmHandle } from "./auth-film"
import styles from "./auth.module.css"

export type AuthMode = "in" | "up" | "forgot" | "reset"
type Field = "name" | "email" | "password"

const COPY: Record<AuthMode, { title: string; text: string; button: string; busy: string; ask: string; link: string; to: AuthMode }> = {
  in: {
    title: "Got today’s photo?",
    text: "Log in and keep your streak going.",
    button: "Log in",
    busy: "Logging in…",
    ask: "New here?",
    link: "Create an account",
    to: "up",
  },
  up: {
    title: "Day 1 starts here.",
    text: "It’s free to join. Connect a wallet later, when you want to collect a reward.",
    button: "Create account",
    busy: "Creating your account…",
    ask: "Already have an account?",
    link: "Log in",
    to: "in",
  },
  forgot: {
    title: "Forgot your password?",
    text: "Enter your email and we’ll send you a link to set a new one.",
    button: "Send the link",
    busy: "Sending…",
    ask: "Remembered it?",
    link: "Log in",
    to: "in",
  },
  // Where the emailed link lands.
  reset: {
    title: "Set a new password.",
    text: "Then get back to your streak.",
    button: "Save password",
    busy: "Saving…",
    ask: "Link not working?",
    link: "Send a new one",
    to: "forgot",
  },
}

const FIELDS: Record<AuthMode, Field[]> = {
  in: ["email", "password"],
  up: ["name", "email", "password"],
  forgot: ["email"],
  reset: ["password"],
}

const EMPTY = { name: "", email: "", password: "" }
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
const wait = (ms: number) =>
  new Promise((done) => setTimeout(done, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms))

function problem(field: Field, value: string, mode: AuthMode) {
  if (field === "email" && !isEmail(value)) {
    return value ? "That email looks incomplete. Try name@example.com." : "Enter your email."
  }
  if (field === "password") {
    if (!value) return "Enter your password."
    const missing = 6 - value.length
    if (mode !== "in" && missing > 0) return `Add ${missing} more ${missing === 1 ? "character" : "characters"}.`
  }
  return ""
}

/** How much of the photo has developed: it follows what has been filled in. */
function developed(mode: AuthMode, { name, email, password }: typeof EMPTY) {
  const mail = isEmail(email) ? 1 : Math.min(0.5, email.length * 0.05)
  const pass = Math.min(1, password.length / 6)
  if (mode === "up") return 0.12 * Math.min(1, name.length / 3) + 0.4 * mail + 0.4 * pass
  if (mode === "forgot") return 0.5 * mail
  if (mode === "reset") return 0.92 * pass
  return 0.46 * mail + 0.46 * pass
}

function explain(error: { code?: string; message?: string }) {
  if (error.code === "invalid_credentials" || error.message === "Invalid login credentials") {
    return "That email and password don’t match. Try again, or reset your password."
  }
  return error.message || "Something went wrong. Try again."
}

/** `next` is where to go once they're in. */
export function AuthForm({ initialMode, next }: { initialMode: AuthMode; next: string }) {
  const router = useRouter()
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState(initialMode)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState(EMPTY)
  const [alert, setAlert] = useState("")
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "sent">("idle")
  const [showPassword, setShowPassword] = useState(false)
  const film = useRef<AuthFilmHandle>(null)
  const inputs = useRef<Partial<Record<Field, HTMLInputElement>>>({})
  const sentTitle = useRef<HTMLHeadingElement>(null)
  // Counts mode changes, so an answer that arrives after the person moved on is ignored.
  const visit = useRef(0)

  const copy = COPY[mode]
  const side = mode === "up" ? "up" : "in"
  const shows = (field: Field) => FIELDS[mode].includes(field)

  useEffect(() => {
    film.current?.roll(side)
    film.current?.develop(status === "done" || status === "sent" ? (mode === "forgot" ? 0.5 : 1) : developed(mode, values))
  }, [side, mode, values, status])

  useEffect(() => {
    if (status === "sent") sentTitle.current?.focus()
  }, [status])

  useEffect(
    () => () => {
      visit.current++
    },
    [],
  )

  function change(to: AuthMode, focus?: Field) {
    visit.current++
    setMode(to)
    setErrors(EMPTY)
    setAlert("")
    setStatus("idle")
    film.current?.clearRings()
    if (focus) requestAnimationFrame(() => inputs.current[focus]?.focus())
  }

  function type(field: Field, value: string) {
    setValues((now) => ({ ...now, [field]: value }))
    setErrors((now) => ({ ...now, [field]: "" }))
    setAlert("")
  }

  function check(field: Field) {
    const message = problem(field, values[field], mode)
    setErrors((now) => ({ ...now, [field]: message }))
    return !message
  }

  async function request() {
    const email = values.email.trim()
    if (mode === "in") return signIn(email, values.password)
    if (mode === "up") return signUp(email, values.password, values.name.trim())
    if (mode === "forgot") {
      return supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth?mode=reset` })
    }
    const { data } = await supabase.auth.getSession()
    if (!data.session) return { error: { message: "This link has expired. Ask for a new one below." } }
    return supabase.auth.updateUser({ password: values.password })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (status !== "idle") return
    const wrong = FIELDS[mode].filter((field) => !check(field))
    if (wrong.length) {
      inputs.current[wrong[0]]?.focus()
      return
    }

    const now = visit.current
    setStatus("busy")
    setAlert("")
    let error: { code?: string; message?: string } | null
    try {
      error = (await request()).error
    } catch {
      error = { message: "We couldn’t reach Get Staked. Check your connection and try again." }
    }
    if (now !== visit.current) return

    if (error) {
      setStatus("idle")
      setAlert(explain(error))
      if (mode !== "forgot") {
        inputs.current.password?.focus()
        inputs.current.password?.select()
      }
      return
    }

    if (mode === "forgot") {
      setStatus("sent")
      return
    }

    film.current?.develop(1)
    film.current?.snap()
    if (mode === "up") {
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        await wait(1300)
        if (now === visit.current) setStatus("sent")
        return
      }
    }
    setStatus("done")
    await wait(1300)
    if (now === visit.current) router.push(next)
  }

  const input = (field: Field) => ({
    id: field,
    name: field,
    value: values[field],
    ref: (node: HTMLInputElement | null) => {
      if (node) inputs.current[field] = node
    },
    onChange: (event: { target: HTMLInputElement }) => type(field, event.target.value),
    onBlur: () => {
      if (values[field] && status === "idle") check(field)
    },
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": `${field}-err`,
  })

  return (
    <div className={`${landingFonts} ${styles.auth}`}>
      <main className={styles.page} data-mode={side}>
        <Link href="/" className={styles.logo}>
          Get Staked
        </Link>
        <AuthFilm start={initialMode === "up" ? "up" : "in"} ref={film} />

        <div className={styles.form}>
          {status === "sent" ? (
            <div className={styles.sent}>
              <h1 ref={sentTitle} tabIndex={-1}>
                Check your email.
              </h1>
              <p className={styles.sub}>
                {mode === "up" ? "Tap the link we sent to" : "If there’s an account for"}{" "}
                <strong className={styles.address}>{values.email.trim()}</strong>
                {mode === "up" ? " and day 1 begins." : ", a link to set a new password is on its way."}
              </p>
              <p>
                Wrong address?{" "}
                <button type="button" className={styles.text} onClick={() => change(mode, "email")}>
                  Change it
                </button>
              </p>
            </div>
          ) : (
            /* method=post keeps the password out of the address bar if the page is used before it has loaded. */
            <form method="post" noValidate onSubmit={submit}>
              <h1>{copy.title}</h1>
              <p className={styles.sub}>{copy.text}</p>

              {shows("name") && (
                <div className={styles.field}>
                  <div className={styles.label}>
                    <label htmlFor="name">
                      Display name <span>(optional)</span>
                    </label>
                  </div>
                  <div className={styles.box}>
                    <input {...input("name")} type="text" autoComplete="nickname" />
                  </div>
                  <p className={styles.error} id="name-err" />
                </div>
              )}

              {shows("email") && (
                <div className={styles.field}>
                  <div className={styles.label}>
                    <label htmlFor="email">Email</label>
                  </div>
                  <div className={styles.box}>
                    <input
                      {...input("email")}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                    />
                  </div>
                  <p className={styles.error} id="email-err">
                    {errors.email}
                  </p>
                </div>
              )}

              {shows("password") && (
                <div className={styles.field}>
                  <div className={styles.label}>
                    <label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</label>
                    {mode === "in" ? (
                      <button type="button" className={styles.text} onClick={() => change("forgot", "email")}>
                        Forgot it?
                      </button>
                    ) : (
                      <span>6 characters or more</span>
                    )}
                  </div>
                  <div className={`${styles.box} ${styles.passwordBox}`}>
                    <input
                      {...input("password")}
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "in" ? "current-password" : "new-password"}
                      required
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label="Show password"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <p className={styles.error} id="password-err">
                    {errors.password}
                  </p>
                </div>
              )}

              <p className={`${styles.error} ${styles.alert}`} role="alert">
                {alert}
              </p>
              <button
                type="submit"
                className={styles.go}
                aria-disabled={status !== "idle" || undefined}
                data-done={status === "done" || undefined}
              >
                <span aria-live="polite">
                  {status === "done" ? "You’re in" : status === "busy" ? copy.busy : copy.button}
                </span>
              </button>
              {mode === "up" && (
                <p className={styles.agree}>
                  By creating an account you agree to the <Link href="/terms">Terms</Link> and{" "}
                  <Link href="/privacy">Privacy Policy</Link>, and confirm you’re 18 or older.
                </p>
              )}
              <p className={styles.swap}>
                {copy.ask}{" "}
                <button type="button" className={styles.text} onClick={() => change(copy.to)}>
                  {copy.link}
                </button>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
