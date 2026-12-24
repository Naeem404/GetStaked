import Link from "next/link"
import type { ReactNode } from "react"
import { landingFonts } from "@/components/landing/fonts"
import { SUPPORT_EMAIL } from "@/lib/contact"
import styles from "./legal.module.css"

const PAGES = [
  { href: "/privacy", name: "Privacy" },
  { href: "/terms", name: "Terms" },
  { href: "/support", name: "Support" },
]

interface Props {
  path: string
  title: string
  lead: ReactNode
  /** When the words last changed. */
  updated?: string
  children: ReactNode
}

/** Plain pages of text: privacy, terms and support. The phone app opens these too. */
export function LegalPage({ path, title, lead, updated, children }: Props) {
  return (
    <div className={`${landingFonts} ${styles.page}`}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          Get Staked
        </Link>
        <nav aria-label="Legal and support" className={styles.nav}>
          {PAGES.map(({ href, name }) => (
            <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>
              {name}
            </Link>
          ))}
        </nav>
      </header>
      <main className={styles.main}>
        <h1>{title}</h1>
        <p className={styles.lead}>{lead}</p>
        {updated && <p className={styles.updated}>Last changed {updated}</p>}
        {children}
      </main>
    </div>
  )
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.part}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

/** How to reach a person, with the reason in `children`. Shows nothing until there's an address. */
export function EmailUs({ children }: { children?: ReactNode }) {
  if (!SUPPORT_EMAIL) return null
  return (
    <p>
      {children} <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
    </p>
  )
}
