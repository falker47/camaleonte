import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { springTap } from '../constants/animations'
import { useDialog } from '../hooks/useDialog'
import { CUSTOM_CATEGORY, MAX_CUSTOM_WORD_LENGTH, type CustomEntry } from '../utils/customWords'
import { MiniBunting } from './HomeDecorations'
import { SignIcon } from './SignIcon'

export interface CategoryOption {
  name: string
  /** What the category holds, shown under its name; null when it has none. */
  description: string | null
  /** Illustration behind the tile, already blurred; null when it has none. */
  image: string | null
  /** Sets this category can deal in this game (age band and Talpe considered). */
  count: number
  enabled: boolean
  /** Why it cannot be turned off now; null when it can. */
  lockedReason: string | null
}

interface Props {
  /** The categories that count: «Le nostre parole» is among them only once it has entries. */
  categories: CategoryOption[]
  customEntries: CustomEntry[]
  /** Adds an entry to «Le nostre parole»; returns what is wrong with it, or null. */
  onAddCustom: (words: string[]) => string | null
  onRemoveCustom: (index: number) => void
  onToggle: (name: string) => void
  onClose: () => void
}

/** The panel fills the phone's height and sizes itself on it, like Ruoli speciali (it is
    portalled to <body>, so the stage variables don't reach it). --u goes from 0px on a
    360x640 phone to 1px on a 412x915 one. */
const PANEL_SCALE = {
  '--u': 'clamp(0px, calc((100cqh - 614px) / 280), 1px)',
} as CSSProperties

/** Notebook paper for «Le nostre parole»: a colour of its own (cream) and simple shapes,
    like the blurred backdrops of the other categories. */
const NOTEBOOK: CSSProperties = {
  background: [
    'linear-gradient(90deg, transparent 0 18px, rgba(244,63,94,0.55) 18px 20px, transparent 20px)',
    'repeating-linear-gradient(180deg, transparent 0 15px, rgba(59,130,246,0.35) 15px 16px)',
    'radial-gradient(70% 60% at 80% 20%, #fff7e0, transparent 70%)',
    'linear-gradient(160deg, #f1e3bd, #c9a868)',
  ].join(', '),
}

const entriesLabel = (count: number) => `${count} ${count === 1 ? 'voce' : 'voci'}`

export default function CategoriesOverlay({ categories, customEntries, onAddCustom, onRemoveCustom, onToggle, onClose }: Props) {
  const { ref, titleId } = useDialog<HTMLElement>(true, onClose)
  const reduceMotion = useReducedMotion()
  const [view, setView] = useState<'grid' | 'editor'>('grid')
  const [feedback, setFeedback] = useState<string | null>(null)
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const builtIn = categories.filter(category => category.name !== CUSTOM_CATEGORY)
  const custom = categories.find(category => category.name === CUSTOM_CATEGORY) ?? null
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
        className="relative isolate flex h-full max-h-[920px] w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-teal-200/25 bg-[#162b3b] shadow-[0_22px_72px_rgba(0,0,0,0.60)] [container-type:size] focus:outline-none"
        style={PANEL_SCALE}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.14 }}
        onClick={e => e.stopPropagation()}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-teal-400/15 via-cyan-300/[0.04] to-transparent" />
        <MiniBunting className="h-16 opacity-30" />

        {view === 'editor'
          ? (
            <CustomEditor
              titleId={titleId}
              entries={customEntries}
              onAdd={onAddCustom}
              onRemove={onRemoveCustom}
              onBack={() => setView('grid')}
            />
          )
          : (
            <>
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 pb-[calc(8px_+_2*var(--u))] pt-[calc(12px_+_8*var(--u))]">
                <div>
                  <h3 id={titleId} className="text-lg font-bold text-white">Categorie</h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-300">Scegli da dove pescare le parole</p>
                </div>
                <button
                  onClick={onClose}
                  className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-bold text-slate-200 transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300"
                  aria-label="Chiudi"
                >
                  ✕
                </button>
              </div>

              {/* One row per category, as before, sharing the height: no scroll on any phone held
                  upright. It scrolls only when even the smallest rows don't fit (a phone held sideways). */}
              <div className="relative z-10 grid min-h-0 flex-1 auto-rows-[minmax(48px,1fr)] gap-[calc(6px_+_2*var(--u))] overflow-y-auto overscroll-contain px-4 py-[calc(8px_+_4*var(--u))]">
                {builtIn.map(category => (
                  <CategoryRow key={category.name} category={category} onPress={() => handlePress(category)} />
                ))}
                <CustomRow
                  option={custom}
                  entryCount={customEntries.length}
                  onPress={() => (custom ? handlePress(custom) : setView('editor'))}
                  onEdit={() => setView('editor')}
                />
              </div>

              <div className="relative z-10 shrink-0 border-t border-white/10 bg-slate-950/35 px-5 pb-[calc(10px_+_6*var(--u))] pt-[calc(8px_+_4*var(--u))]">
                <motion.button
                  onClick={onClose}
                  className="w-full glass-button rounded-2xl py-[calc(12px_+_2*var(--u))] text-sm font-semibold"
                  {...springTap}
                >
                  Conferma ({enabledCount} di {categories.length})
                </motion.button>
                {/* Explains a category that cannot be turned off, without shifting the grid: just above the footer. */}
                <div role="status" aria-live="polite" aria-atomic="true" className="pointer-events-none absolute bottom-[calc(100%_+_4px)] left-4 right-4 z-20">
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
              </div>
            </>
          )}
      </motion.section>
    </div>,
    document.body
  )
}

function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-black leading-none transition-colors ${on
        ? 'border-teal-300 bg-teal-400 text-slate-950'
        : 'border-slate-500 bg-transparent text-transparent'
        }`}
    >
      ✓
    </span>
  )
}

/** Name and short description. On low phones the description keeps to one line, so the
    eight rows fit; from about 700px of panel up it may take two. */
function RowText({ name, description, on }: { name: string; description: string | null; on: boolean }) {
  return (
    <span aria-hidden="true" className="min-w-0 flex-1">
      <span className="block truncate text-[length:calc(15px_+_1*var(--u))] font-semibold leading-tight">{name}</span>
      {description && (
        <span className={`mt-0.5 line-clamp-2 text-[length:calc(12px_+_1*var(--u))] leading-snug [@container(max-height:700px)]:line-clamp-1 ${on ? 'text-slate-300' : 'text-slate-500'}`}>
          {description}
        </span>
      )}
    </span>
  )
}

const ROW_FRAME = 'relative isolate flex min-h-[48px] w-full flex-[1_1_0] items-center gap-3 overflow-hidden rounded-2xl border px-3.5 py-[calc(4px_+_4*var(--u))] text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300'
const ROW_ON = 'border-teal-300/45 bg-teal-500/20 text-white'
const ROW_OFF = 'border-white/10 bg-slate-900/60 text-slate-400 hover:border-teal-200/30 hover:text-slate-200'
/** The lobby's dark veil, deeper on the left where the text sits. */
const ROW_VEIL = 'pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[rgba(8,13,30,0.84)] via-[rgba(8,13,30,0.70)] to-[rgba(8,13,30,0.62)]'

function CategoryRow({ category, onPress }: { category: CategoryOption; onPress: () => void }) {
  const on = category.enabled
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${category.name}${category.description ? `: ${category.description}` : ''}, ${entriesLabel(category.count)}`}
      onClick={onPress}
      className={`${ROW_FRAME} ${on ? ROW_ON : ROW_OFF}`}
    >
      {category.image && (
        <>
          <img
            src={category.image}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={`pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover transition-[filter,opacity] duration-150 ${on ? '' : 'opacity-40 grayscale'}`}
          />
          <span aria-hidden="true" className={ROW_VEIL} />
        </>
      )}
      <Check on={on} />
      <RowText name={category.name} description={category.description} on={on} />
      <span aria-hidden="true" className={`shrink-0 text-[11px] font-medium tabular-nums ${on ? 'text-teal-200/80' : 'text-slate-500'}`}>
        {entriesLabel(category.count)}
      </span>
    </button>
  )
}

/**
 * «Le nostre parole», on notebook paper. Empty, a tap opens the editor and it stays out of
 * the counts. With entries it turns on and off like the others; «✎ Modifica», a button of
 * its own where the others show their count, opens the editor.
 */
function CustomRow({ option, entryCount, onPress, onEdit }: { option: CategoryOption | null; entryCount: number; onPress: () => void; onEdit: () => void }) {
  if (option === null) {
    return (
      <button
        type="button"
        aria-label={`${CUSTOM_CATEGORY}: nessuna voce, tocca per scriverle`}
        onClick={onPress}
        className={`${ROW_FRAME} border-dashed border-amber-200/50 text-white`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-45" style={NOTEBOOK} />
        <span aria-hidden="true" className={ROW_VEIL} />
        <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 bg-black/30 text-slate-100"><SignIcon sign="+" size="10px" /></span>
        <RowText name={CUSTOM_CATEGORY} description="Tocca per scriverle" on />
        <span aria-hidden="true" className="shrink-0 rounded-full bg-black/45 px-2 py-1 text-[11px] font-semibold leading-none text-amber-100">vuota</span>
      </button>
    )
  }

  const on = option.enabled
  return (
    <div className="relative flex min-h-[48px] flex-[1_1_0]">
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${CUSTOM_CATEGORY}: ${entriesLabel(entryCount)} scritte da voi, ${entriesLabel(option.count)} in gioco`}
        onClick={onPress}
        className={`${ROW_FRAME} pr-28 ${on ? ROW_ON : ROW_OFF}`}
      >
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 transition-opacity duration-150 ${on ? '' : 'opacity-40 grayscale'}`} style={NOTEBOOK} />
        <span aria-hidden="true" className={ROW_VEIL} />
        <Check on={on} />
        <RowText name={CUSTOM_CATEGORY} description={`${entriesLabel(option.count)}, scritte da voi`} on={on} />
      </button>
      {/* Apart from the area that turns the category on and off. */}
      <button
        type="button"
        onClick={onEdit}
        className="absolute right-2.5 top-1/2 z-10 flex h-8 -translate-y-1/2 items-center gap-1 rounded-full border border-white/25 bg-slate-950/70 px-2.5 text-[12px] font-semibold text-white shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
      >
        <span aria-hidden="true">✎</span> Modifica
      </button>
    </div>
  )
}

const FIELDS = [
  { placeholder: 'Parola 1', label: 'Prima parola' },
  { placeholder: 'Parola 2', label: 'Seconda parola' },
  { placeholder: '3ª (facoltativa)', label: 'Terza parola, facoltativa' },
]

/** «Le nostre parole»: the add row on top, so the keyboard never covers it; the list below scrolls. */
function CustomEditor({ titleId, entries, onAdd, onRemove, onBack }: {
  titleId: string
  entries: CustomEntry[]
  onAdd: (words: string[]) => string | null
  onRemove: (index: number) => void
  onBack: () => void
}) {
  const [words, setWords] = useState(['', '', ''])
  const [error, setError] = useState<string | null>(null)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const canAdd = words[0].trim().length > 0 && words[1].trim().length > 0

  const submit = () => {
    const problem = onAdd(words)
    if (problem) {
      setError(problem)
      return
    }
    setWords(['', '', ''])
    setError(null)
    inputs.current[0]?.focus()
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (index < FIELDS.length - 1) inputs.current[index + 1]?.focus()
    else submit()
  }

  const field = (index: number) => (
    <input
      ref={el => { inputs.current[index] = el }}
      type="text"
      value={words[index]}
      onChange={e => {
        const next = [...words]
        next[index] = e.target.value
        setWords(next)
        setError(null)
      }}
      onKeyDown={e => handleKeyDown(index, e)}
      enterKeyHint={index < FIELDS.length - 1 ? 'next' : 'done'}
      placeholder={FIELDS[index].placeholder}
      aria-label={FIELDS[index].label}
      aria-invalid={error !== null && index < 2}
      autoComplete="off"
      spellCheck={false}
      maxLength={MAX_CUSTOM_WORD_LENGTH}
      className={`glass-input h-11 min-w-0 flex-1 rounded-xl px-3 text-[15px] ${error !== null && index < 2 ? 'border-rose-500/60' : ''}`}
      style={{ userSelect: 'text', touchAction: 'auto' }}
    />
  )

  return (
    <>
      <div className="relative z-10 flex items-center gap-3 border-b border-white/10 px-4 pb-[calc(8px_+_2*var(--u))] pt-[calc(12px_+_8*var(--u))]">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-white/10 pl-2 pr-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12.5 15l-5-5 5-5" /></svg>
          Categorie
        </button>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="truncate text-lg font-bold leading-tight text-white">{CUSTOM_CATEGORY}</h3>
          <p className="text-xs font-medium text-slate-300">{entriesLabel(entries.length)} · per ogni età</p>
        </div>
      </div>

      <div className="relative z-10 shrink-0 border-b border-white/10 px-4 py-3">
        <div className="flex gap-2">
          {field(0)}
          {field(1)}
        </div>
        <div className="mt-2 flex gap-2">
          {field(2)}
          <motion.button
            type="button"
            onClick={submit}
            disabled={!canAdd}
            className={`h-11 shrink-0 rounded-xl px-4 text-sm font-bold ${canAdd ? 'glass-button' : 'cursor-not-allowed border border-white/5 bg-white/5 text-slate-500'}`}
            {...(canAdd ? springTap : {})}
          >
            Aggiungi
          </motion.button>
        </div>
        <p role={error ? 'alert' : undefined} className={`mt-1.5 text-[11px] leading-snug ${error ? 'font-semibold text-rose-300' : 'text-slate-400'}`}>
          {error ?? 'Parole simili, una a testa. La 3ª serve per giocare con 2 Talpe.'}
        </p>
      </div>

      {entries.length === 0
        ? (
          <p className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-6 text-center text-sm leading-snug text-slate-400">
            Ancora nessuna voce. Per esempio: Spritz · Negroni · Bellini.
          </p>
        )
        : (
          <ul className="relative z-10 m-0 flex min-h-0 flex-1 list-none flex-col gap-1.5 overflow-y-auto overscroll-contain px-4 py-3">
            {entries.map((entry, index) => {
              const label = [entry.wordA, entry.wordB, entry.wordC].filter(Boolean).join(' · ')
              return (
                <li key={label} className="glass flex min-h-11 shrink-0 items-center gap-2 rounded-xl py-1.5 pl-3">
                  <span className="min-w-0 flex-1 text-[14px] leading-snug text-white">
                    {entry.wordA}<span className="text-slate-500"> · </span>{entry.wordB}
                    {entry.wordC && <><span className="text-slate-500"> · </span><span className="text-slate-300">{entry.wordC}</span></>}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    aria-label={`Togli ${label}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-teal-300"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        )}

      <div className="relative z-10 shrink-0 border-t border-white/10 bg-slate-950/35 px-5 pb-[calc(10px_+_6*var(--u))] pt-[calc(8px_+_4*var(--u))]">
        <motion.button
          onClick={onBack}
          className="w-full glass-button rounded-2xl py-[calc(12px_+_2*var(--u))] text-sm font-semibold"
          {...springTap}
        >
          Fatto
        </motion.button>
      </div>
    </>
  )
}
