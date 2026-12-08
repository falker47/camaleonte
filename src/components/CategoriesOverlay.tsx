import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { springTap } from '../constants/animations'
import { AGE_BAND_OPTIONS } from '../constants/gameConfig'
import type { AgeBand } from '../store/types'
import { useDialog } from '../hooks/useDialog'
import { useGameStore } from '../store/gameStore'
import { BUNTING_COLORS, MiniBunting } from './HomeDecorations'

/** One step per age band: taller, with a bigger number, as it adds words; in a festoon colour
 *  (green, cyan, violet: no amber, since dark letters on amber recall a well-known adult logo). */
const AGE_STEPS: Record<AgeBand, { height: string; size: number; color: string; deep: string; soft: string; ring: string }> = {
  6: { height: 'h-[60px]', size: 26, color: BUNTING_COLORS[0], deep: '#16a34a', soft: 'rgba(74,222,128,0.12)', ring: 'rgba(74,222,128,0.45)' },
  10: { height: 'h-[70px]', size: 31, color: BUNTING_COLORS[3], deep: '#0891b2', soft: 'rgba(34,211,238,0.12)', ring: 'rgba(34,211,238,0.45)' },
  14: { height: 'h-[80px]', size: 36, color: BUNTING_COLORS[2], deep: '#7c3aed', soft: 'rgba(167,139,250,0.12)', ring: 'rgba(167,139,250,0.45)' },
}
// Dark letters on the bright chosen step look thinner than bright ones on dark: they get a bit bigger.
const CHOSEN_GROWTH = 2

/** Age of the youngest player: words too hard or too delicate for it are not dealt.
 *  The steps grow with the age, since each band adds words to the one before.
 *  As a demo (the tutorial) it only shows: no count, no focus, no taps. */
export function AgeSteps({ ageBand, deckSize, labelId, onChange, demo = false }: { ageBand: AgeBand; deckSize?: number; labelId: string; onChange?: (ageBand: AgeBand) => void; demo?: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <div role="group" aria-labelledby={labelId} className={`shrink-0 rounded-2xl border border-white/10 bg-slate-950/55 px-3 pb-3 pt-2.5 ${demo ? 'pointer-events-none' : 'mb-1'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span id={labelId} className="text-sm font-semibold leading-tight text-white">Età del più giovane</span>
        {deckSize !== undefined && (
          <span className="text-[11px] font-medium tabular-nums text-slate-400">{deckSize} {deckSize === 1 ? 'voce' : 'voci'}</span>
        )}
      </div>
      <div className="mt-2 flex items-end gap-1.5">
        {AGE_BAND_OPTIONS.map(option => {
          const selected = option.value === ageBand
          const step = AGE_STEPS[option.value]
          return (
            <motion.button
              key={option.value}
              type="button"
              aria-pressed={selected}
              tabIndex={demo ? -1 : undefined}
              onClick={() => onChange?.(option.value)}
              whileTap={reduceMotion || demo ? undefined : { scale: 0.96 }}
              className={`flex ${step.height} flex-1 flex-col items-center justify-center rounded-xl pt-px transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300`}
              style={{
                background: selected ? `linear-gradient(180deg, ${step.color}, ${step.deep})` : step.soft,
                boxShadow: selected ? `0 6px 18px ${step.ring}` : `inset 0 0 0 1px ${step.ring}`,
              }}
            >
              {/* Number and group trimmed to their letters, so together they sit exactly in the middle. */}
              <span
                className="font-brand leading-none [text-box:trim-both_cap_alphabetic]"
                style={{ fontSize: step.size + (selected ? CHOSEN_GROWTH : 0), color: selected ? '#0b1220' : step.color }}
              >
                {option.label}
              </span>
              <span
                className={`mt-2 pl-[0.05em] uppercase leading-none tracking-wider [text-box:trim-both_cap_alphabetic] ${selected ? 'text-[11px] font-extrabold' : 'text-[10px] font-bold'}`}
                style={{ color: selected ? '#0b1220' : '#cbd5e1' }}
              >
                {option.group}
              </span>
            </motion.button>
          )
        })}
      </div>
      <p className="mt-2 flex items-center gap-2 whitespace-nowrap text-xs leading-tight text-slate-200" aria-live="polite">
        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: AGE_STEPS[ageBand].color }} />
        {AGE_BAND_OPTIONS.find(option => option.value === ageBand)?.description}
      </p>
    </div>
  )
}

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
  const categoryHint = useGameStore(s => s.config.categoryHint ?? false)
  const setCategoryHint = useGameStore(s => s.setCategoryHint)
  const [feedback, setFeedback] = useState<string | null>(null)
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const enabledCount = categories.filter(category => category.enabled).length
  // Sets this game can deal: the categories turned on, at this age.
  const deckSize = categories.reduce((sum, category) => sum + (category.enabled ? category.count : 0), 0)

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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-bold text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300 relative before:absolute before:-inset-1 before:content-['']"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        <div className="relative z-10 flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain px-4 py-3">
          <AgeSteps ageBand={ageBand} deckSize={deckSize} labelId={`${titleId}-age`} onChange={onChangeAgeBand} />

          {/* Easier for beginners: the Camaleonte knows what the word is about. */}
          <button
            type="button"
            role="switch"
            aria-checked={categoryHint}
            onClick={() => setCategoryHint(!categoryHint)}
            className="mb-1 flex w-full shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/55 px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-tight text-white">Aiuto al Camaleonte</span>
              <span className="mt-0.5 block text-xs leading-snug text-slate-300">Vede la categoria della parola</span>
            </span>
            <span
              aria-hidden="true"
              className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-150 ${categoryHint ? 'border-teal-300 bg-teal-400' : 'border-slate-500 bg-slate-800'}`}
            >
              <span
                className={`absolute top-0.5 h-[18px] w-[18px] rounded-full shadow transition-[left,background-color] duration-150 motion-reduce:transition-none ${categoryHint ? 'left-[22px] bg-slate-950' : 'left-0.5 bg-slate-300'}`}
              />
            </span>
          </button>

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
