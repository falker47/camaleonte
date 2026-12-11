import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { springTap } from '../constants/animations'
import { useDialog } from '../hooks/useDialog'
import { MiniBunting } from './HomeDecorations'

interface SpecialRoleConfig {
  id: string
  label: string
  emoji: string
  description: string
  /** Backdrop in the role's colour, already blurred, like the category rows. */
  image: string
  /** Bright tone of that colour: border, glow and check of the active row. */
  accent: string
  enabled: boolean
  minPlayers: number
  slotCost?: number
}

/** The panel fills the phone's height and sizes itself on it (it is portalled to <body>, so the
    stage variables don't reach it). --u goes from 0px on a 360x640 phone to 1px on a 412x915 one:
    `calc(16px + 2 * var(--u))` is 16px on the small phone and 18px on the tall one.
    --uw also waits for the width, for the text of the rows: on a narrow phone a bigger title
    would cut «Romeo & Giulietta». */
const PANEL_SCALE = {
  '--u': 'clamp(0px, calc((100cqh - 614px) / 280), 1px)',
  '--uw': 'min(var(--u), clamp(0px, calc((100cqi - 328px) / 52), 1px))',
} as CSSProperties

interface Props {
  roles: SpecialRoleConfig[]
  playerCount: number
  slotsRemaining: number
  onToggle: (id: string) => void
  onClose: () => void
}

export default function SpecialRolesOverlay({ roles, playerCount, slotsRemaining, onToggle, onClose }: Props) {
  const { ref, titleId } = useDialog<HTMLElement>(true, onClose)

  const activeCount = roles.filter(r => r.enabled && playerCount >= r.minPlayers).length
  const reduceMotion = useReducedMotion()
  const [feedback, setFeedback] = useState<string | null>(null)
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current)
  }, [])

  const showFeedback = (message: string) => {
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current)
    setFeedback(message)
    feedbackTimeout.current = setTimeout(() => {
      setFeedback(null)
      feedbackTimeout.current = null
    }, 2200)
  }

  const handleRolePress = (role: SpecialRoleConfig) => {
    if (playerCount < role.minPlayers) {
      showFeedback(`Servono almeno ${role.minPlayers} giocatori per attivare ${role.label}.`)
      return
    }
    if (!role.enabled && slotsRemaining < (role.slotCost ?? 1)) {
      showFeedback(`Non ci sono abbastanza giocatori liberi per ${role.label}.`)
      return
    }

    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current)
    feedbackTimeout.current = null
    setFeedback(null)
    onToggle(role.id)
  }

  const sortedRoles = [...roles].sort((a, b) => {
    const aLocked = playerCount < a.minPlayers ? 1 : 0
    const bLocked = playerCount < b.minPlayers ? 1 : 0
    return aLocked - bLocked
  })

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
        className="relative isolate flex h-full max-h-[920px] [container-type:size] focus:outline-none w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-teal-200/25 bg-[#162b3b] shadow-[0_22px_72px_rgba(0,0,0,0.60)]"
        style={PANEL_SCALE}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.14 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Lightweight, static tropical accents; no fullscreen filters or scaling. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-teal-400/15 via-cyan-300/[0.04] to-transparent" />
        <MiniBunting className="h-16 opacity-30" />
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-5 pb-[calc(8px_+_2*var(--u))] pt-[calc(12px_+_8*var(--u))]">
          <div>
            <h3 id={titleId} className="text-lg leading-[calc(24px_+_4*var(--u))] font-bold text-white">Ruoli speciali</h3>
            <p className="mt-0.5 text-xs font-medium text-slate-300">Rendono il gioco più imprevedibile</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-bold text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300 relative before:absolute before:-inset-1 before:content-['']"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        {/* Roles list: the rows of the Categorie panel, with the role's colour behind.
            The rows share the height left, so all six fit; it scrolls only when even
            their smallest size doesn't fit (a phone held sideways). */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-[calc(6px_+_4*var(--u))] overflow-y-auto overscroll-contain px-4 py-[calc(8px_+_6*var(--u))]">
          {sortedRoles.map(role => {
            const locked = playerCount < role.minPlayers
            const active = role.enabled && !locked
            const noSlots = !active && slotsRemaining < (role.slotCost ?? 1)
            const disabled = locked || noSlots
            const requirement = locked ? `Minimo ${role.minPlayers} giocatori.` : noSlots ? 'Slot insufficienti.' : `Minimo ${role.minPlayers} giocatori.`
            return (
              <button
                key={role.id}
                type="button"
                aria-pressed={active}
                aria-disabled={disabled}
                aria-label={`${role.label}: ${role.description} ${requirement}`}
                onClick={() => handleRolePress(role)}
                className={`relative isolate flex w-full flex-[1_0_auto] items-center gap-[calc(10px_+_4*var(--uw))] overflow-hidden rounded-2xl border px-4 py-[calc(7px_+_7*var(--u))] text-left transition-[border-color,box-shadow,transform] duration-200 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${active
                  ? 'text-white'
                  : disabled
                    ? 'border-white/[0.06] bg-slate-900/60 text-slate-400'
                    : 'border-white/10 bg-slate-900/60 text-slate-200 hover:border-white/25 hover:text-white'
                  }`}
                style={active ? {
                  borderColor: role.accent,
                  boxShadow: `0 0 0 1px ${role.accent}, 0 10px 26px -10px ${role.accent}, inset 0 1px 0 rgba(255,255,255,0.22)`,
                } : undefined}
              >
                {/* Off, the colour stays (dimmed) so every role is recognisable; only a locked role turns grey.
                    On, it comes out in full: brighter picture, lighter veil. */}
                <img
                  src={role.image}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={`pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover transition-[filter,opacity] duration-200 ${active ? 'saturate-[1.3] brightness-[1.1]' : disabled ? 'opacity-25 grayscale' : 'opacity-50'}`}
                />
                <span aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[rgba(8,13,30,0.86)] via-[rgba(8,13,30,0.72)] to-[rgba(8,13,30,0.62)] transition-opacity duration-200 ${active ? 'opacity-0' : 'opacity-100'}`} />
                <span aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[rgba(8,13,30,0.66)] via-[rgba(8,13,30,0.34)] to-[rgba(8,13,30,0.16)] transition-opacity duration-200 ${active ? 'opacity-100' : 'opacity-0'}`} />
                <span
                  aria-hidden="true"
                  className={`flex size-[calc(24px_+_4*var(--uw))] shrink-0 items-center justify-center rounded-full border text-[length:calc(13px_+_1*var(--uw))] font-black leading-none transition-[background-color,border-color,color,transform] duration-200 ${active
                    ? 'scale-110 text-slate-950'
                    : disabled
                      ? 'border-slate-600 bg-slate-800/80 text-slate-400'
                      : 'border-slate-400/80 bg-black/20 text-transparent'
                    }`}
                  style={active ? { background: role.accent, borderColor: 'rgba(255,255,255,0.85)', boxShadow: `0 0 14px ${role.accent}` } : undefined}
                >
                  {disabled
                    ? (
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm3 0h4V7a2 2 0 0 0-4 0z" />
                      </svg>
                    )
                    : '✓'}
                </span>
                <span aria-hidden="true" className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-[calc(6px_+_2*var(--uw))] text-[length:calc(16px_+_2*var(--uw))] font-bold leading-tight">
                    <span className={`shrink-0 text-[length:calc(18px_+_4*var(--uw))] leading-none ${disabled ? 'opacity-60 grayscale' : ''}`}>{role.emoji}</span>
                    <span className="truncate">{role.label}</span>
                    {/* Where the categories show their size: how many players the role needs.
                        On the title line, so the description below gets the whole width. */}
                    <span
                      className={`ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-[calc(6px_+_2*var(--uw))] py-1 text-[length:calc(10.5px_+_1.5*var(--uw))] font-semibold leading-none tabular-nums ${disabled ? 'bg-amber-400/10 text-amber-200' : active ? 'bg-black/35 text-white' : 'bg-black/25 text-slate-300'}`}
                    >
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="7" r="4.5" />
                        <path d="M3 21.5c0-4.7 4-8 9-8s9 3.3 9 8z" />
                      </svg>
                      {noSlots && !locked ? 'al completo' : `${role.minPlayers}+`}
                    </span>
                  </span>
                  <span className={`mt-[calc(3px_+_3*var(--u))] block text-[length:calc(12px_+_2*var(--uw))] leading-[calc(15px_+_5*var(--uw))] text-pretty ${active ? 'text-white/90' : disabled ? 'text-slate-500' : 'text-slate-300/90'}`}>
                    {role.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="relative z-10 shrink-0 border-t border-white/10 bg-slate-950/35 px-5 pb-[calc(10px_+_6*var(--u))] pt-[calc(8px_+_4*var(--u))]">
          <motion.button
            onClick={onClose}
            className="w-full glass-button font-semibold py-[calc(12px_+_2*var(--u))] rounded-2xl text-sm"
            {...springTap}
          >
            {activeCount > 0 ? `Conferma (${activeCount} attiv${activeCount === 1 ? 'o' : 'i'})` : 'Chiudi'}
          </motion.button>
          {/* Explain locked roles without shifting the list or the CTA: just above the footer. */}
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
      </motion.section>
    </div>,
    document.body
  )
}
