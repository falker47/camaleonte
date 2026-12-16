import { useState, useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import type { Role, SpecialRole } from '../store/types'
import Particles from './Particles'
import { MiniBunting, BUNTING_COLORS } from './HomeDecorations'
import { vibrate } from '../utils/vibrate'
import { useSettled } from '../hooks/useSettled'
import { springTap } from '../constants/animations'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'

interface Props {
  playerName: string
  word: string | null
  role: Role
  specialRole?: SpecialRole
  specialRoleExtra?: string
  /** Shown to the Camaleonte when the category hint is on. */
  category?: string
  onDone: () => void
  isLast?: boolean
}

type Phase = 'waiting' | 'revealed' | 'hidden'

// One card for every role: same surface, same three lines in the same place.
// The Talpa must not guess it is one, and whoever glances from the side must
// not spot the Camaleonte by colour, picture or layout.
const SPECIAL_ROLE_CARD: Record<SpecialRole, { badge: string; chip: string; text: (extra?: string) => ReactNode }> = {
  buffone: {
    badge: '🃏 Il Buffone',
    chip: 'bg-red-500/20 border-red-400/35 text-red-300',
    text: () => 'Se ti eliminano al turno 1, guadagni +2 pt bonus!',
  },
  eterno: {
    badge: "🎐 L'Eterno",
    chip: 'bg-cyan-500/20 border-cyan-400/35 text-cyan-300',
    text: () => "Vota anche dopo l'eliminazione; in parità decide chi eliminare.",
  },
  duellante: {
    badge: '⚔️ Il Duellante',
    chip: 'bg-blue-500/20 border-blue-400/35 text-blue-300',
    text: extra => <>Sfidi <span className="font-bold">{extra}</span>! Chi esce per primo cede 1 pt all'altro.</>,
  },
  romeo: {
    badge: '💕 Romeo',
    chip: 'bg-rose-400/20 border-rose-300/35 text-rose-300',
    text: () => "Il tuo destino è legato a Giulietta: se uno di voi esce, esce anche l'altro.",
  },
  giulietta: {
    badge: '💕 Giulietta',
    chip: 'bg-rose-400/20 border-rose-300/35 text-rose-300',
    text: () => "Il tuo destino è legato a Romeo: se uno di voi esce, esce anche l'altro.",
  },
  riccio: {
    badge: '🦔 Il Riccio',
    chip: 'bg-yellow-500/20 border-yellow-400/35 text-yellow-300',
    text: () => 'Se ti eliminano, potrai scegliere un giocatore da eliminare con te.',
  },
  oracolo: {
    badge: "🔮 L'Oracolo",
    chip: 'bg-purple-500/20 border-purple-400/35 text-purple-300',
    text: () => 'Se ti eliminano, potrai svelare il ruolo di un giocatore a tua scelta.',
  },
}

/** Keeps the longest single word on one line; longer phrases wrap on two. */
function headlineSize(text: string): number {
  const longest = Math.max(...text.split(/\s+/).map(part => part.length))
  const fit = Math.floor(270 / (longest * 0.64))
  return Math.max(22, Math.min(text.length > 14 ? 30 : 40, fit))
}

export default function PrivacyReveal({ playerName, word, role, specialRole, specialRoleExtra, category, onDone, isLast }: Props) {
  const [phase, setPhase] = useState<Phase>('waiting')
  const [showHide, setShowHide] = useState(false)
  const [showParticles, setShowParticles] = useState(false)
  const reduceMotion = useReducedMotion()
  const frontRef = useRef<HTMLDivElement>(null)
  // A second tap meant for the previous button must not turn the card or skip ahead.
  const settled = useSettled(phase)

  // Reset when player changes
  useEffect(() => {
    setPhase('waiting')
    setShowHide(false)
    setShowParticles(false)
  }, [playerName])

  // Delay before showing "Ho visto" button
  useEffect(() => {
    if (phase === 'revealed') {
      const t = setTimeout(() => setShowHide(true), 800)
      return () => clearTimeout(t)
    } else {
      setShowHide(false)
    }
  }, [phase])

  const handleCardTap = () => {
    if (phase === 'waiting' && settled) {
      vibrate(25)
      setPhase('revealed')
      if (!reduceMotion) {
        setShowParticles(true)
        setTimeout(() => setShowParticles(false), 1500)
      }
    }
  }

  // Screen readers read the card only once it is turned, then start from it.
  useEffect(() => {
    if (phase === 'revealed') frontRef.current?.focus({ preventScroll: true })
  }, [phase])

  const handleHide = () => {
    setPhase('hidden')
  }

  const isCamaleonte = role === 'camaleonte'
  const label = isCamaleonte ? 'Sei il' : 'La tua parola'
  const headline = isCamaleonte ? 'Camaleonte' : (word ?? '')
  const hint = isCamaleonte ? 'Non hai nessuna parola. Bluffa!' : 'Dai un indizio, senza dirla!'
  const special = specialRole ? SPECIAL_ROLE_CARD[specialRole] : null

  return (
    <AnimatePresence mode="wait">
    <motion.div
      key={playerName}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col items-center gap-6 w-full"
    >
      {/* Card */}
      <div
        className={`relative perspective-1000 w-full max-w-xs h-[264px] [@media(max-height:700px)]:h-[240px] rounded-3xl ${phase === 'waiting' ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-300' : ''}`}
        onClick={handleCardTap}
        role={phase === 'waiting' ? 'button' : undefined}
        tabIndex={phase === 'waiting' ? 0 : undefined}
        aria-label={phase === 'waiting' ? `Carta di ${playerName}: tocca per rivelare` : undefined}
        onKeyDown={phase === 'waiting' ? e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleCardTap()
          }
        } : undefined}
      >
        <div
          className={`relative w-full h-full transform-style-3d transition-transform duration-500 motion-reduce:transition-none ${phase === 'revealed' ? 'rotate-y-180' : ''}`}
        >
          {/* Back — the same for everyone */}
          <div
            aria-hidden={phase !== 'hidden'}
            className="jungle-card absolute inset-0 backface-hidden rounded-3xl flex flex-col items-center justify-center gap-3 pt-6"
          >
            <MiniBunting className="h-12 opacity-45" />
            {phase === 'hidden' ? (
              <>
                <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-teal-300/45 bg-teal-400/10 text-teal-200">
                  <svg aria-hidden="true" className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <p className="font-marker text-teal-100 text-lg">Parola vista</p>
              </>
            ) : (
              <>
                <img
                  src={camaleonteAvatar}
                  alt=""
                  width={128}
                  height={128}
                  className="h-20 w-20 rounded-full ring-2 ring-teal-300/45 shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
                />
                <p className="font-marker text-teal-100 text-lg">Tocca per rivelare</p>
              </>
            )}
          </div>
          {/* The waiting card's border pulses on a layer of its own: only its opacity moves,
              so the card itself is never repainted. */}
          {phase === 'waiting' && !reduceMotion && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 backface-hidden rounded-3xl border border-[rgba(94,234,212,0.75)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          {/* Front — word or role, always in the same three lines */}
          <div
            ref={frontRef}
            tabIndex={-1}
            aria-hidden={phase !== 'revealed'}
            className="jungle-card absolute inset-0 backface-hidden rotate-y-180 rounded-3xl focus:outline-none flex flex-col items-center justify-center px-6 pt-7 pb-4 text-center"
          >
            <MiniBunting className="h-12 opacity-45" />
            <p className="font-marker text-teal-200 text-[15px] leading-tight">{label}</p>
            <p
              className="font-brand uppercase text-white leading-[1.05] mt-2 [text-wrap:balance] [text-shadow:0_2px_12px_rgba(0,0,0,0.45)]"
              style={{ fontSize: headlineSize(headline) }}
            >
              {headline}
            </p>
            {isCamaleonte && category ? (
              <p className="mt-2 text-sm text-teal-50/85">
                Categoria: <span className="font-bold text-white">{category}</span>. Bluffa!
              </p>
            ) : (
              <p className="mt-2 text-sm text-teal-50/85">{hint}</p>
            )}
            {special && (
              <div className="mt-2.5 flex flex-col items-center gap-1.5">
                <span className={`inline-block rounded-full border text-sm font-bold px-4 py-1 ${special.chip}`}>
                  {special.badge}
                </span>
                <p className="text-[13px] leading-snug text-teal-50/80">
                  {special.text(specialRoleExtra)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Particles on reveal */}
        {showParticles && (
          <Particles
            colors={BUNTING_COLORS}
            style="burst"
            origin="center"
          />
        )}
      </div>

      {/* Buttons */}
      {phase === 'waiting' && (
        <p className="text-slate-300 text-sm">Tocca la carta per vedere la tua parola</p>
      )}

      {phase === 'revealed' && showHide && (
        <motion.button
          onClick={handleHide}
          className="w-full max-w-xs glass-button-secondary font-semibold py-4 rounded-2xl"
          {...springTap}
        >
          Ho visto — Nascondi
        </motion.button>
      )}

      {phase === 'hidden' && (
        <motion.button
          onClick={() => { if (settled) onDone() }}
          className="w-full max-w-xs glass-button py-4 rounded-2xl"
          {...springTap}
        >
          {isLast ? 'Tutti pronti — Inizia!' : 'Prossimo giocatore →'}
        </motion.button>
      )}
    </motion.div>
    </AnimatePresence>
  )
}
