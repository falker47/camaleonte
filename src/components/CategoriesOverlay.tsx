import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { springTap } from '../constants/animations'
import { AGE_BAND_OPTIONS } from '../constants/gameConfig'
import type { AgeBand } from '../store/types'
import { useDialog } from '../hooks/useDialog'
import { MiniBunting } from './HomeDecorations'

export interface CategoryOption {
  name: string
  /** What the category holds, shown under its name; null when it has none. */
  description: string | null
  /** Illustration behind the row, already blurred; null when it has none. */
  image: string | null
  /** Sets this category can deal in this game (age band and Talpe considered). */
  count: number
  enabled: boolean
  /** Why it cannot be turned off now; null when it can. */
  lockedReason: string | null
}

interface Props {
  categories: CategoryOption[]
  ageBand: AgeBand
  onChangeAgeBand: (ageBand: AgeBand) => void
  onToggle: (name: string) => void
  onClose: () => void
}

export default function CategoriesOverlay({ categories, ageBand, onChangeAgeBand, onToggle, onClose }: Props) {
  const { ref, titleId } = useDialog<HTMLElement>(true, onClose)
  const reduceMotion = useReducedMotion()
  const [feedback, setFeedback] = useState<string | null>(null)
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const enabledCount = categories.filter(category => category.enabled).length

  useEffect(() => () => {
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current)
  }, [])

  const handlePress = (category: CategoryOption) => {
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current)
    feedbackTimeout.current = null
    if (category.enabled && category.lockedReason) {
      setFeedback(category.lockedReason)
      feedbackTimeout.current = setTimeout(() => {
        setFeedback(null)
        feedbackTimeout.current = null
      }, 2200)
      return
    }
    setFeedback(null)
    onToggle(category.name)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 pt-[calc(var(--safe-top)+0.75rem)] pr-[calc(var(--safe-right)+1rem)] pb-[calc(var(--safe-bottom)+0.75rem)] pl-[calc(var(--safe-left)+1rem)]"
      onClick={onClose}
    >
      <motion.section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative isolate flex max-h-full focus:outline-none w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-teal-200/25 bg-[#162b3b] shadow-[0_22px_72px_rgba(0,0,0,0.60)]"
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.14 }}
        onClick={e => e.stopPropagation()}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-teal-400/15 via-cyan-300/[0.04] to-transparent" />
        <MiniBunting className="h-16 opacity-30" />
        <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 pb-2.5 pt-5">
          <div>
            <h3 id={titleId} className="text-lg font-bold text-white">Categorie</h3>
            <p className="mt-0.5 text-xs font-medium text-slate-300">Scegli da dove pescare le parole</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-bold text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        <div className="relative z-10 flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain px-4 py-3">
          {/* Age of the youngest player: words too hard or too delicate for it are not dealt. */}
          <div
            role="group"
            aria-labelledby={`${titleId}-age`}
            className={`mb-1 shrink-0 rounded-2xl border px-3 py-2.5 transition-colors duration-150 ${ageBand < 14
              ? 'border-teal-300/45 bg-teal-500/20'
              : 'border-white/10 bg-slate-800/85'
              }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="text-xl leading-none" aria-hidden="true">👪</span>
              <span id={`${titleId}-age`} className="text-sm font-semibold leading-tight text-white">Età del più giovane</span>
            </span>
            <div className="mt-2 flex gap-1.5">
              {AGE_BAND_OPTIONS.map(option => {
                const selected = option.value === ageBand
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeAgeBand(option.value)}
                    className={`h-10 flex-1 rounded-xl border text-sm font-bold tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${selected
                      ? 'border-teal-300/70 bg-teal-500 text-slate-950'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-teal-200/30 hover:text-white'
                      }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
            <p className={`mt-1.5 text-xs leading-tight ${ageBand < 14 ? 'text-teal-300' : 'text-slate-400'}`} aria-live="polite">
              {AGE_BAND_OPTIONS.find(option => option.value === ageBand)?.description}
            </p>
          </div>

          {categories.map(category => (
            <button
              key={category.name}
              type="button"
              aria-pressed={category.enabled}
              aria-label={`${category.name}${category.description ? `: ${category.description}` : ''}, ${category.count} ${category.count === 1 ? 'voce' : 'voci'}`}
              onClick={() => handlePress(category)}
              className={`relative isolate flex w-full shrink-0 items-center gap-3 overflow-hidden rounded-2xl border px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${category.enabled
                ? 'border-teal-300/45 bg-teal-500/20 text-white'
                : 'border-white/10 bg-slate-900/60 text-slate-400 hover:border-teal-200/30 hover:text-slate-200'
                }`}
            >
              {category.image && (
                <>
                  <img
                    src={category.image}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={`pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover transition-[filter,opacity] duration-150 ${category.enabled ? '' : 'opacity-40 grayscale'}`}
                  />
                  {/* The lobby's dark veil, deeper on the left where the text sits. */}
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[rgba(8,13,30,0.84)] via-[rgba(8,13,30,0.70)] to-[rgba(8,13,30,0.62)]" />
                </>
              )}
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-black leading-none transition-colors ${category.enabled
                  ? 'border-teal-300 bg-teal-400 text-slate-950'
                  : 'border-slate-500 bg-transparent text-transparent'
                  }`}
              >
                ✓
              </span>
              <span aria-hidden="true" className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold leading-tight">{category.name}</span>
                {category.description && (
                  <span className={`mt-0.5 block text-xs leading-snug ${category.enabled ? 'text-slate-300' : 'text-slate-500'}`}>
                    {category.description}
                  </span>
                )}
              </span>
              <span aria-hidden="true" className={`shrink-0 text-[11px] font-medium tabular-nums ${category.enabled ? 'text-teal-200/80' : 'text-slate-500'}`}>
                {category.count} {category.count === 1 ? 'voce' : 'voci'}
              </span>
            </button>
          ))}
        </div>

        <div className="relative z-10 shrink-0 border-t border-white/10 bg-slate-950/35 px-5 pb-4 pt-3">
          <motion.button
            onClick={onClose}
            className="w-full glass-button font-semibold py-3 rounded-2xl text-sm"
            {...springTap}
          >
            Conferma ({enabledCount} di {categories.length})
          </motion.button>
        </div>
        {/* Explains a category that cannot be turned off, without shifting the list. */}
        <div role="status" aria-live="polite" aria-atomic="true" className="pointer-events-none absolute bottom-[78px] left-4 right-4 z-20">
          <AnimatePresence mode="wait">
            {feedback && (
              <motion.p
                key={feedback}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.15 }}
                className="rounded-xl border border-amber-300/35 bg-slate-950/95 px-3 py-2.5 text-center text-xs font-semibold leading-snug text-amber-100 shadow-lg"
              >
                {feedback}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.section>
    </div>,
    document.body
  )
}
