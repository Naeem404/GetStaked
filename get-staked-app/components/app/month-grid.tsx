"use client"

import { useState } from "react"
import { addDays, dayName } from "@/lib/days"
import type { Today } from "@/lib/today"
import styles from "./app.module.css"

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const monthOf = (day: string) => day.slice(0, 7)
const firstOf = (month: string) => `${month}-01`

function moveMonth(month: string, by: number) {
  const [year, number] = month.split("-").map(Number)
  const moved = new Date(year, number - 1 + by, 1)
  return `${moved.getFullYear()}-${String(moved.getMonth() + 1).padStart(2, "0")}`
}

/** One square for every day of a month. Green ones have an approved photo. */
export function MonthGrid({ today }: { today: Today }) {
  const { day, counts, firstDay, waitingDays } = today
  const [month, setMonth] = useState(monthOf(day))
  const first = firstOf(month)
  const blanks = (new Date(`${first}T12:00:00`).getDay() + 6) % 7
  const length = Number(addDays(firstOf(moveMonth(month, 1)), -1).slice(8))
  const title = new Date(`${first}T12:00:00`).toLocaleDateString("en", { month: "long", year: "numeric" })

  const look = (date: string) => {
    const photos = counts[date] ?? 0
    if (photos) return { kind: photos > 1 ? "bright" : "lit", says: photos > 1 ? `${photos} photos approved` : "photo approved" }
    if (waitingDays.has(date)) return { kind: "waiting", says: "waiting for a friend’s answer" }
    if (date === day) return { kind: "open", says: "no photo yet" }
    if (date > day || date < firstDay) return { kind: "blank", says: "" }
    return { kind: "dark", says: "no photo" }
  }

  return (
    <div className={styles.month}>
      <div className={styles.monthHead}>
        <h2 aria-live="polite" className={styles.monthName}>
          {title}
        </h2>
        <div className={styles.arrows}>
          <button
            type="button"
            aria-label="Month before"
            disabled={month <= monthOf(firstDay)}
            onClick={() => setMonth(moveMonth(month, -1))}
          >
            <Arrow d="M17 5l-9 9 9 9" />
          </button>
          <button
            type="button"
            aria-label="Month after"
            disabled={month >= monthOf(day)}
            onClick={() => setMonth(moveMonth(month, 1))}
          >
            <Arrow d="M11 5l9 9-9 9" />
          </button>
        </div>
      </div>
      <div aria-hidden="true" className={styles.week}>
        {WEEK.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      {/* A new key replays the squares filling in. */}
      <ol key={month} className={styles.days}>
        {Array.from({ length }, (_, i) => {
          const date = addDays(first, i)
          const { kind, says } = look(date)
          return (
            <li
              key={date}
              data-kind={kind}
              data-today={date === day || undefined}
              style={{ gridColumnStart: i ? undefined : blanks + 1, animationDelay: `${i * 14}ms` }}
            >
              <span aria-hidden="true">{i + 1}</span>
              <span className={styles.hidden}>
                {date === day ? "Today" : dayName(date)}
                {says && `, ${says}`}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const Arrow = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 28 28" width="24" height="24">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
