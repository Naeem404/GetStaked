"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Loads something, and again whenever `load` changes. The newest load always wins. */
export function useLoad<T>(load: () => Promise<T>, active = true) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const turn = useRef(0)

  const reload = useCallback(async () => {
    const mine = ++turn.current
    try {
      const next = await load()
      if (mine !== turn.current) return
      setData(next)
      setFailed(false)
    } catch (err) {
      if (mine !== turn.current) return
      console.warn("Could not load:", err)
      setFailed(true)
    }
  }, [load])

  useEffect(() => {
    if (active) reload()
    const loads = turn
    return () => {
      loads.current++
    }
  }, [active, reload])

  return { data, failed, reload }
}
