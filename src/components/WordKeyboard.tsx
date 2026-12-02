import { useEffect, useRef } from 'react'
import { vibrate } from '../utils/vibrate'

// Letters only: the guess match ignores accents, apostrophes and hyphens.
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

interface Props {
  /** A lowercase letter, ' ' or 'Backspace'. */
  onKey: (key: string) => void
  onEnter: () => void
}

const KEY = 'flex h-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-base font-semibold text-white transition-colors active:bg-teal-500/35 active:border-teal-400/40'

/**
 * On-screen keyboard for the Camaleonte guess, so the native keyboard never
 * covers half the screen. A physical keyboard keeps working too.
 */
export default function WordKeyboard({ onKey, onEnter }: Props) {
  const handlers = useRef({ onKey, onEnter })
  handlers.current = { onKey, onEnter }
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null)

  const press = (key: string) => {
    vibrate(10)
    handlers.current.onKey(key)
  }

  // Holding the delete key keeps deleting, like a phone keyboard.
  const stopHold = () => {
    if (hold.current) clearTimeout(hold.current)
    hold.current = null
  }
  const startHold = () => {
    stopHold()
    press('Backspace')
    const repeat = (delay: number) => {
      hold.current = setTimeout(() => {
        handlers.current.onKey('Backspace')
        repeat(70)
      }, delay)
    }
    repeat(400)
  }
  useEffect(() => stopHold, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Enter') handlers.current.onEnter()
      else if (e.key === 'Backspace' || e.key === ' ') handlers.current.onKey(e.key)
      else if (/^\p{L}$/u.test(e.key)) handlers.current.onKey(e.key.toLowerCase())
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex w-full flex-col gap-1.5" aria-label="Tastiera">
      {ROWS.map((row, i) => (
        <div key={row} className="flex gap-1">
          {i === 1 && <div className="flex-[0.5]" />}
          {i === 2 && <div className="flex-[1.5]" />}
          {[...row].map(letter => (
            <button key={letter} type="button" onClick={() => press(letter)} className={`${KEY} flex-1 uppercase`}>
              {letter}
            </button>
          ))}
          {i === 1 && <div className="flex-[0.5]" />}
          {i === 2 && (
            <button
              type="button"
              aria-label="Cancella"
              onPointerDown={startHold}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onContextMenu={e => e.preventDefault()}
              className={`${KEY} flex-[1.5] text-lg`}
            >
              ⌫
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-1">
        <div className="flex-[1.5]" />
        <button type="button" onClick={() => press(' ')} className={`${KEY} flex-[7]`}>
          <span className="text-xs text-slate-400">spazio</span>
        </button>
        <div className="flex-[1.5]" />
      </div>
    </div>
  )
}
