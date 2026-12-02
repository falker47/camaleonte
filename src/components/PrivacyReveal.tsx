import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import type { Role, SpecialRole } from '../store/types'
import Particles from './Particles'
import { vibrate } from '../utils/vibrate'
import { springTap } from '../constants/animations'
import camaleonteMascotte from '../assets/brand/camaleonte-mascotte.webp'

interface Props {
  playerName: string
  word: string | null
  role: Role
  specialRole?: SpecialRole
  specialRoleExtra?: string
  onDone: () => void
  isLast?: boolean
}

type Phase = 'waiting' | 'revealed' | 'hidden'

// Stessa carta per tutti i ruoli: la Talpa non deve capire di esserlo e chi
// guarda di lato non deve riconoscere il Camaleonte dal colore.
const CARD_COLOR = 'from-indigo-700 to-indigo-900'
const REVEAL_PARTICLE_COLORS = ['#818cf8', '#6366f1', '#a5b4fc']

const ROLE_TEXT_COLORS: Record<Role, string> = {
  civile: 'text-white',
  talpa: 'text-white',
  camaleonte: 'text-white',
}

export default function PrivacyReveal({ playerName, word, role, specialRole, specialRoleExtra, onDone, isLast }: Props) {
  const [phase, setPhase] = useState<Phase>('waiting')
  const [showHide, setShowHide] = useState(false)
  const [showParticles, setShowParticles] = useState(false)
  const reduceMotion = useReducedMotion()
  const frontRef = useRef<HTMLDivElement>(null)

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
    if (phase === 'waiting') {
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

  const textColor = ROLE_TEXT_COLORS[role]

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
        className={`relative perspective-1000 w-full max-w-xs rounded-3xl ${phase === 'waiting' ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300' : ''}`}
        style={{ height: '220px' }}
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
          {/* Back — privacy */}
          <motion.div
            aria-hidden={phase !== 'hidden'}
            className="absolute inset-0 backface-hidden rounded-3xl glass flex flex-col items-center justify-center gap-3 shadow-2xl"
            style={{ borderColor: 'rgba(255,255,255,0.15)' }}
            animate={phase === 'waiting' && !reduceMotion ? {
              borderColor: [
                'rgba(255,255,255,0.12)',
                'rgba(99,102,241,0.6)',
                'rgba(255,255,255,0.12)',
              ],
            } : {}}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            {phase === 'hidden' ? (
              <>
                <div className="text-5xl">✓</div>
                <p className="text-slate-300 text-sm">Parola vista</p>
              </>
            ) : (
              <>
                <div className="text-5xl">👁️</div>
                <p className="text-slate-300 text-sm">Tocca per rivelare</p>
              </>
            )}
          </motion.div>
          {/* Front — word */}
          <div
            ref={frontRef}
            tabIndex={-1}
            aria-hidden={phase !== 'revealed'}
            className={`absolute inset-0 backface-hidden rotate-y-180 rounded-3xl focus:outline-none bg-gradient-to-br ${CARD_COLOR} border border-white/10 flex flex-col items-center justify-center gap-3 shadow-2xl px-6`}
          >
            {role === 'camaleonte' ? (
              <>
                <img src={camaleonteMascotte} alt="" width={357} height={270} className="h-16 w-auto" />
                <p className={`text-2xl font-black ${textColor}`}>Sei il Camaleonte</p>
                <p className={`text-sm text-center ${textColor} opacity-80`}>Non hai nessuna parola. Bluffa!</p>
                {specialRole === 'eterno' && (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span className="inline-block rounded-full bg-cyan-800/30 border border-cyan-600/30 text-cyan-200 text-sm font-bold px-4 py-1">
                      🎐 L'Eterno
                    </span>
                    <p className={`text-[13px] leading-snug text-center ${textColor} opacity-80`}>
                      Vota anche se viene eliminato; in parità decide chi eliminare.
                    </p>
                  </div>
                )}
                {specialRole === 'duellante' && (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span className="inline-block rounded-full bg-blue-800/30 border border-blue-600/30 text-blue-200 text-sm font-bold px-4 py-1">
                      ⚔️ Il Duellante
                    </span>
                    <p className={`text-xs text-center ${textColor} opacity-60`}>
                      Il tuo nemico è <span className="font-bold">{specialRoleExtra}</span>
                    </p>
                  </div>
                )}
                {specialRole === 'romeo' && (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span className="inline-block rounded-full bg-rose-600/30 border border-rose-400/30 text-rose-200 text-sm font-bold px-4 py-1">
                      💕 Romeo
                    </span>
                    <p className={`text-xs text-center ${textColor} opacity-60`}>
                      Il tuo destino è legato a Giulietta.
                    </p>
                  </div>
                )}
                {specialRole === 'giulietta' && (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span className="inline-block rounded-full bg-rose-600/30 border border-rose-400/30 text-rose-200 text-sm font-bold px-4 py-1">
                      💕 Giulietta
                    </span>
                    <p className={`text-xs text-center ${textColor} opacity-60`}>
                      Il tuo destino è legato a Romeo.
                    </p>
                  </div>
                )}
                {specialRole === 'riccio' && (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span className="inline-block rounded-full bg-yellow-800/30 border border-yellow-600/30 text-yellow-200 text-sm font-bold px-4 py-1">
                      🦔 Il Riccio
                    </span>
                    <p className={`text-xs text-center ${textColor} opacity-60`}>
                      Se eliminato, trascini qualcuno con te.
                    </p>
                  </div>
                )}
                {specialRole === 'oracolo' && (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span className="inline-block rounded-full bg-purple-950/40 border border-purple-700/30 text-purple-300 text-sm font-bold px-4 py-1">
                      🔮 L'Oracolo
                    </span>
                    <p className={`text-xs text-center ${textColor} opacity-60`}>
                      Se eliminato, sveli il ruolo di un giocatore.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className={`text-xs uppercase tracking-widest ${textColor} opacity-70`}>
                  La tua parola
                </p>
                <p className={`text-3xl font-black text-center ${textColor}`}>{word}</p>
                {specialRole === 'buffone' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-red-500/20 border border-red-400/30 text-red-400 text-sm font-bold px-4 py-1">
                      🃏 Il Buffone
                    </span>
                    <p className={`text-sm text-center ${textColor} opacity-60`}>
                      Se vieni eliminato al turno 1, guadagni +2 pt bonus!
                    </p>
                  </div>
                )}
                {specialRole === 'eterno' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-400 text-sm font-bold px-4 py-1">
                      🎐 L'Eterno
                    </span>
                    <p className={`text-[13px] leading-snug text-center ${textColor} opacity-80`}>
                      Vota anche se viene eliminato; in parità decide chi eliminare.
                    </p>
                  </div>
                )}
                {specialRole === 'duellante' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-blue-900/20 border border-blue-700/30 text-blue-400 text-sm font-bold px-4 py-1">
                      ⚔️ Il Duellante
                    </span>
                    <p className={`text-sm text-center ${textColor} opacity-60`}>
                      Sfidi <span className="font-bold">{specialRoleExtra}</span>! Eliminalo per rubargli 1 pt.
                    </p>
                  </div>
                )}
                {specialRole === 'romeo' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-rose-400/20 border border-rose-300/30 text-rose-300 text-sm font-bold px-4 py-1">
                      💕 Romeo
                    </span>
                    <p className={`text-sm text-center ${textColor} opacity-60`}>
                      Il tuo destino è legato a Giulietta. Se uno di voi viene eliminato, anche l'altro lo sarà.
                    </p>
                  </div>
                )}
                {specialRole === 'giulietta' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-rose-400/20 border border-rose-300/30 text-rose-300 text-sm font-bold px-4 py-1">
                      💕 Giulietta
                    </span>
                    <p className={`text-sm text-center ${textColor} opacity-60`}>
                      Il tuo destino è legato a Romeo. Se uno di voi viene eliminato, anche l'altro lo sarà.
                    </p>
                  </div>
                )}
                {specialRole === 'riccio' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-yellow-500/20 border border-yellow-400/30 text-yellow-400 text-sm font-bold px-4 py-1">
                      🦔 Il Riccio
                    </span>
                    <p className={`text-sm text-center ${textColor} opacity-60`}>
                      Se vieni eliminato, potrai scegliere un giocatore da eliminare con te.
                    </p>
                  </div>
                )}
                {specialRole === 'oracolo' && (
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <span className="inline-block rounded-full bg-purple-900/20 border border-purple-700/30 text-purple-400 text-sm font-bold px-4 py-1">
                      🔮 L'Oracolo
                    </span>
                    <p className={`text-sm text-center ${textColor} opacity-60`}>
                      Se vieni eliminato, potrai svelare il ruolo di un giocatore a tua scelta.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Particles on reveal */}
        {showParticles && (
          <>
            <Particles
              colors={REVEAL_PARTICLE_COLORS}
              style="burst"
              origin="center"
            />
          </>
        )}
      </div>

      {/* Buttons */}
      {phase === 'waiting' && (
        <p className="text-slate-400 text-sm">Tocca la carta per vedere la tua parola</p>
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
          onClick={onDone}
          className="w-full max-w-xs font-semibold py-4 rounded-2xl text-white"
          style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.8), rgba(79,70,229,0.9))',
            border: '1px solid rgba(99,102,241,0.4)',
            boxShadow: '0 8px 32px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
          }}
          {...springTap}
        >
          {isLast ? 'Tutti pronti — Inizia!' : 'Prossimo giocatore →'}
        </motion.button>
      )}
    </motion.div>
    </AnimatePresence>
  )
}
