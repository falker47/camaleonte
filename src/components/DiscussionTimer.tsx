import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { vibrate } from '../utils/vibrate'

const DEFAULT_SECONDS = 120
const WARNING_SECONDS = 10

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/**
 * Optional discussion timer: off until someone taps it. It counts from the end
 * time, so it stays right even if the phone sleeps, and buzzes when time is up.
 */
export default function DiscussionTimer({ seconds = DEFAULT_SECONDS }: { seconds?: number }) {
  const reduceMotion = useReducedMotion()
  const [endAt, setEndAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const remaining = endAt === null ? seconds : Math.max(0, Math.ceil((endAt - now) / 1000))
  const running = endAt !== null && remaining > 0
  const finished = endAt !== null && remaining === 0

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [running])

  useEffect(() => {
    if (finished) vibrate([300, 150, 300, 150, 600])
  }, [finished])

  const handleClick = () => {
    if (endAt === null) {
      const start = Date.now()
      setNow(start)
      setEndAt(start + seconds * 1000)
    } else {
      setEndAt(null)
    }
  }

  const label = finished
    ? 'Tempo scaduto. Tocca per azzerare il timer'
    : running
      ? `Timer in corso, restano ${formatClock(remaining)}. Tocca per fermarlo`
      : `Avvia il timer di discussione da ${formatClock(seconds)}`

  const tone = finished
    ? 'border-rose-400/40 bg-rose-500/15 text-rose-100'
    : running && remaining <= WARNING_SECONDS
      ? 'border-amber-300/35 bg-amber-300/10 text-amber-100'
      : running
        ? 'border-teal-400/30 bg-teal-400/10 text-teal-100'
        : 'border-white/10 bg-white/[0.035] text-slate-300 hover:bg-white/[0.06]'

  return (
    <>
      <motion.button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${tone}`}
        animate={finished && !reduceMotion ? { scale: [1, 1.06, 1] } : { scale: 1 }}
        transition={finished && !reduceMotion ? { duration: 0.9, repeat: Infinity } : { duration: 0.15 }}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 2" />
          <path d="M10 2h4" />
        </svg>
        <span className="tabular-nums">
          {finished ? 'Tempo!' : running ? formatClock(remaining) : `Timer ${formatClock(seconds)}`}
        </span>
      </motion.button>
      <span className="sr-only" aria-live="polite">{finished ? 'Tempo scaduto' : ''}</span>
    </>
  )
}
