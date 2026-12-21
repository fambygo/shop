"use client"

import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"

const SAFETY_MS = 10000

function SearchParamsWatcher({ onChange }: { onChange: () => void }) {
  const searchParams = useSearchParams()
  const key = searchParams.toString()

  useEffect(() => {
    onChange()
  }, [key, onChange])

  return null
}

// NProgress-style top bar. A click on an internal link starts it (or lib/progress.ts for buttons),
// it trickles toward 90%, and it finishes when the pathname or query string changes (or after a safety timeout).
export function TopProgress() {
  const pathname = usePathname()
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(false)
  const active = useRef(false)
  const timers = useRef<{ trickle?: ReturnType<typeof setInterval>; safety?: ReturnType<typeof setTimeout>; fade?: ReturnType<typeof setTimeout>; reset?: ReturnType<typeof setTimeout> }>({})

  const clearTimers = useCallback(() => {
    const t = timers.current
    clearInterval(t.trickle)
    clearTimeout(t.safety)
    clearTimeout(t.fade)
    clearTimeout(t.reset)
  }, [])

  const done = useCallback(() => {
    if (!active.current) return
    active.current = false
    clearTimers()
    setProgress(100)
    timers.current.fade = setTimeout(() => {
      setVisible(false)
      timers.current.reset = setTimeout(() => setProgress(0), 250)
    }, 200)
  }, [clearTimers])

  const start = useCallback(() => {
    if (active.current) return
    active.current = true
    clearTimers()
    setVisible(true)
    setProgress(10)
    timers.current.trickle = setInterval(() => setProgress((p) => p + (90 - p) * 0.1), 250)
    timers.current.safety = setTimeout(done, SAFETY_MS)
  }, [clearTimers, done])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (!(e.target instanceof Element)) return
      const a = e.target.closest("a")
      if (!a || !a.href || a.hasAttribute("download") || (a.target && a.target !== "_self")) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin) return
      // A link to the page we're on cancels any navigation still loading, so no path change will ever finish the bar
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        done()
        return
      }
      start()
    }
    document.addEventListener("click", onClick)
    // Back/forward can also cancel a pending navigation without changing the path
    window.addEventListener("popstate", done)
    // Work that isn't a link click (a button calling the server) drives the bar through lib/progress.ts
    window.addEventListener("top-progress:start", start)
    window.addEventListener("top-progress:done", done)
    return () => {
      document.removeEventListener("click", onClick)
      window.removeEventListener("popstate", done)
      window.removeEventListener("top-progress:start", start)
      window.removeEventListener("top-progress:done", done)
    }
  }, [start, done])

  useEffect(() => {
    done()
  }, [pathname, done])

  useEffect(() => clearTimers, [clearTimers])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 transition-opacity duration-200" style={{ opacity: visible ? 1 : 0 }}>
      <Suspense fallback={null}>
        <SearchParamsWatcher onChange={done} />
      </Suspense>
      <div className="h-full border-y border-r bg-primary" style={{ width: `${progress}%`, transition: progress === 0 ? "none" : "width 250ms linear" }} />
    </div>
  )
}
