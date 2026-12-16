import { useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { springTap } from '../constants/animations'
import { CAMALEONTE_GUESS_POINTS } from '../constants/gameConfig'
import { createInitialGuessSession, GUESS_SECONDS } from '../store/gameSnapshot'
import { getSessionResultScreen } from '../utils/gameDuration'
import WordKeyboard from '../components/WordKeyboard'
import RoleCounts from '../components/RoleCounts'
import { RoleAvatar } from '../components/RoleAvatar'
import { hasOpenOverlay } from '../hooks/useBackClose'
import { fitFontSize } from '../utils/roundReveal'
import { byHeight } from '../utils/byHeight'
import camaleonteMascotte from '../assets/brand/camaleonte-mascotte.webp'
import { useSettled } from '../hooks/useSettled'

const MAX_GUESS_LENGTH = 40

const QUESTION = 'Qual è la parola dei Custodi?'
// Two capitals stand in for the face before the question, so the whole line fits.
const QUESTION_SIZE = fitFontSize(`MM${QUESTION}`, 26, 16, true)

// The input screen grows with the phone's height: compact on 640px, roomy from 900px.
const INPUT_SPACING = { paddingTop: byHeight(0.5, 1), gap: byHeight(0.75, 1) }
const TOP_GAP = { gap: byHeight(0.625, 1.5) }
const RING = { width: byHeight(3.5, 5.5), height: byHeight(3.5, 5.5) }
const RING_NUMBER = { fontSize: byHeight(1.375, 2.125) }
const ANSWER = { minHeight: byHeight(3.25, 4.25), fontSize: byHeight(1.125, 1.5) }
const SUBMIT = { paddingBlock: byHeight(0.875, 1.25) }

/** Seconds left in a ring that empties as time runs out: amber, then rose and pulsing for the last 10. */
function Countdown({ left }: { left: number }) {
  const reduceMotion = useReducedMotion()
  const urgent = left <= 10
  return (
    <div role="timer" aria-label={`${left} secondi`} className={`relative grid place-items-center ${urgent ? 'text-rose-400' : 'text-amber-400'}`} style={RING}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="rgba(2, 6, 23, 0.55)" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="4" />
        <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength={GUESS_SECONDS} strokeDasharray={`${left} ${GUESS_SECONDS}`} />
      </svg>
      <motion.span
        key={urgent ? left : 'calm'}
        className="relative font-black tabular-nums leading-none"
        style={RING_NUMBER}
        initial={urgent && !reduceMotion ? { scale: 1.3 } : false}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 18 }}
        aria-hidden="true"
      >
        {left}
      </motion.span>
    </div>
  )
}

const RESULT_TONES = {
  correct: { flash: 'rgba(52, 211, 153, 0.18)', mascot: 'drop-shadow-[0_0_22px_rgba(52,211,153,0.45)]', pill: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300' },
  wrong: { flash: 'rgba(244, 63, 94, 0.16)', mascot: 'grayscale opacity-75', pill: 'bg-rose-500/15 border-rose-400/30 text-rose-300' },
}

export default function GuessScreen() {
  const eliminatedThisTurno = useGameStore(s => s.eliminatedThisTurno)
  const linkedEliminatedThisTurno = useGameStore(s => s.linkedEliminatedThisTurno)
  const players = useGameStore(s => s.players)
  const submitCamaleonteGuess = useGameStore(s => s.submitCamaleonteGuess)
  const camaleonteGuessResult = useGameStore(s => s.camaleonteGuessResult)
  const winner = useGameStore(s => s.winner)
  const nextTurno = useGameStore(s => s.nextTurno)
  const guessSession = useGameStore(s => s.guessSession)
  const setGuessSession = useGameStore(s => s.setGuessSession)
  const reduceMotion = useReducedMotion()

  const { phase, draft: guess, timeLeft, privacyLocked } = guessSession

  const gameOver = winner !== null
  // Each phase puts a different button under the same thumb: ignore taps for a moment after a change.
  const settled = useSettled(phase)

  // Countdown is part of the resumable game state. It pauses while privacy-locked
  // and while a dialog (Esci, Ricomincia) covers the keyboard.
  useEffect(() => {
    if (phase !== 'input' || privacyLocked || timeLeft <= 0) return

    const id = setInterval(() => {
      if (hasOpenOverlay()) return
      setGuessSession(session => {
        if (session.phase !== 'input' || session.privacyLocked) return session
        return { ...session, timeLeft: Math.max(0, session.timeLeft - 1) }
      })
    }, 1000)

    return () => clearInterval(id)
  }, [phase, privacyLocked, timeLeft, setGuessSession])

  // Auto-submit exactly once when the persisted timer reaches zero.
  useEffect(() => {
    if (phase === 'input' && !privacyLocked && timeLeft === 0) {
      submitCamaleonteGuess('')
      setGuessSession({ phase: 'result', privacyLocked: false })
    }
  }, [phase, privacyLocked, timeLeft, submitCamaleonteGuess, setGuessSession])

  const typeKey = (key: string) => settled && setGuessSession(session => {
    const draft = session.draft
    if (key === 'Backspace') return { ...session, draft: draft.slice(0, -1) }
    if (key === ' ' && (draft.length === 0 || draft.endsWith(' '))) return session
    if (draft.length >= MAX_GUESS_LENGTH) return session
    return { ...session, draft: draft + key }
  })

  const handleSubmit = () => {
    if (!settled || guess.trim().length === 0) return
    submitCamaleonteGuess(guess.trim())
    setGuessSession({ phase: 'result', privacyLocked: false })
  }

  const handleContinue = () => {
    if (!settled) return
    const store = useGameStore.getState()
    // If linked partner is a camaleonte that hasn't guessed yet, give them a turn
    if (linkedEliminatedThisTurno?.role === 'camaleonte' && linkedEliminatedThisTurno.id !== eliminatedThisTurno?.id) {
      store.goTo('camaleonte_guess')
      useGameStore.setState({
        eliminatedThisTurno: linkedEliminatedThisTurno,
        linkedEliminatedThisTurno: null,
        camaleonteGuessResult: null,
        guessSession: createInitialGuessSession(),
      })
      return
    }
    // If Riccio strike is pending, go to strike screen (even if last_two triggered — Riccio can invalidate it)
    if (store.riccioStrikeActive) {
      store.goTo('riccio_strike')
      return
    }
    // If Oracolo reveal is pending, go to reveal screen
    if (store.oracoloRevealActive && !gameOver) {
      store.goTo('oracolo_reveal')
      return
    }
    if (gameOver) {
      store.goTo(getSessionResultScreen(store.manche, store.players.length, store.config.duration))
    } else {
      nextTurno()
    }
  }

  // Privacy screen — also shown again after background/restore while input was private.
  if (phase === 'privacy' || (phase === 'input' && privacyLocked)) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 px-5 py-8 gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="text-6xl">📱</div>
          <p className="text-slate-400 text-sm">Passa il telefono a</p>
          <h2 className="text-3xl font-black text-white text-center">
            {eliminatedThisTurno?.name}
          </h2>
          <p className="text-slate-400 text-center text-sm max-w-xs">
            Gli altri giocatori non devono guardare lo schermo!
          </p>
          <p className="text-teal-400 text-sm font-semibold mt-1">
            {phase === 'privacy'
              ? `Avrai ${GUESS_SECONDS} secondi per indovinare la parola!`
              : `Tentativo in pausa — restano ${timeLeft} secondi.`}
          </p>
        </div>
        <motion.button
          onClick={() => { if (settled) setGuessSession({ phase: 'input', privacyLocked: false }) }}
          className="w-full max-w-xs bg-teal-500 hover:bg-teal-400 active:bg-teal-600 text-black font-bold py-5 rounded-2xl text-lg transition-colors shadow-[0_8px_32px_rgba(20,184,166,0.3)]"
          {...springTap}
        >
          {phase === 'privacy' ? 'Inizia il tentativo' : 'Riprendi tentativo'}
        </motion.button>
      </div>
    )
  }

  // Input screen — secret word guess
  if (phase === 'input') {
    return (
      <div className="flex flex-col items-center flex-1 px-3 pb-5 short:pb-3" style={INPUT_SPACING}>
        {/* Question and answer at the top, keyboard within thumb reach at the bottom. */}
        <div className="flex flex-col items-center justify-center flex-1 w-full px-2" style={TOP_GAP}>
          <Countdown left={timeLeft} />
          <div className="@container flex w-full flex-col items-center gap-2">
            <h2 className="whitespace-nowrap font-black text-white text-center" style={{ fontSize: QUESTION_SIZE }}>
              <RoleAvatar role="civile" ring={2} className="mr-2 inline-block size-[1.3em] align-[-0.3em]" />
              {QUESTION}
            </h2>
            <p className="text-slate-400 text-center text-sm max-w-xs short:hidden">
              Nessuno vedrà cosa hai scritto.
            </p>
          </div>
          <div
            role="textbox"
            aria-readonly="true"
            aria-label="La tua risposta"
            className="w-full glass-input rounded-2xl px-4 py-2.5 flex items-center justify-center font-semibold text-center whitespace-pre-wrap break-all"
            style={ANSWER}
          >
            {guess
              ? <span className="uppercase tracking-wide">{guess}</span>
              : <span className="text-slate-500 font-normal">Scrivi la parola...</span>}
            <span className="ml-0.5 inline-block h-[1.2em] w-0.5 shrink-0 rounded-full bg-teal-400 animate-pulse" />
          </div>
        </div>
        <div className="w-full flex flex-col gap-3">
          <WordKeyboard onKey={typeKey} onEnter={handleSubmit} />
          <motion.button
            onClick={handleSubmit}
            disabled={guess.trim().length === 0}
            style={SUBMIT}
            className={`w-full rounded-2xl font-bold text-lg transition-all ${
              guess.trim().length > 0
                ? 'bg-teal-500 hover:bg-teal-400 active:bg-teal-600 text-black shadow-[0_8px_32px_rgba(20,184,166,0.3)]'
                : 'bg-white/5 text-slate-500 cursor-not-allowed border border-white/5'
            }`}
            whileHover={guess.trim().length > 0 ? springTap.whileHover : {}}
            whileTap={guess.trim().length > 0 ? springTap.whileTap : {}}
            transition={springTap.transition}
          >
            Rispondo!
          </motion.button>
        </div>
      </div>
    )
  }

  // Result screen, laid out like the elimination: the Camaleonte, its name, the outcome, who is left.
  const isCorrect = camaleonteGuessResult === 'correct'
  const name = eliminatedThisTurno?.name ?? ''
  const tone = isCorrect ? RESULT_TONES.correct : RESULT_TONES.wrong

  return (
    <div className="flex flex-col items-center justify-center flex-1 px-5 py-[min(2rem,2.5vh)] gap-[min(2rem,3vh)]">
      {/* Background flash, skipped with "Riduci movimento" */}
      {!reduceMotion && (
        <motion.div
          className="absolute inset-0 pointer-events-none z-0"
          style={{ backgroundColor: tone.flash }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.6 }}
        />
      )}

      <div className="@container w-full flex flex-col items-center gap-2.5 relative z-10">
        <motion.img
          src={camaleonteMascotte}
          alt="Il Camaleonte"
          width={357}
          height={270}
          className={`block h-[min(7rem,15vh)] w-auto ${tone.mascot}`}
          initial={{ scale: 0 }}
          // A wrong answer shakes its head once it has landed.
          animate={isCorrect || reduceMotion ? { scale: 1 } : { scale: 1, x: [0, -10, 10, -6, 6, 0] }}
          transition={{ scale: { type: 'spring', stiffness: 300, damping: 15 }, x: { delay: 0.35, duration: 0.45 } }}
        />
        <p className="text-slate-400 text-sm uppercase tracking-widest">Tentativo del Camaleonte</p>
        <motion.h2
          className="w-full text-center font-black leading-tight text-white break-words"
          style={{ fontSize: fitFontSize(name, 36, 22, true) }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {name}
        </motion.h2>
        <motion.span
          className={`inline-block rounded-full border px-4 py-1.5 text-lg font-bold ${tone.pill}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {isCorrect ? `Parola indovinata · +${CAMALEONTE_GUESS_POINTS} punti` : 'Parola sbagliata'}
        </motion.span>
      </div>

      <motion.div
        className="w-full max-w-xs relative z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">Restano in gioco</p>
        <RoleCounts players={players} />
      </motion.div>

      <motion.button
        onClick={handleContinue}
        className="w-full max-w-xs glass-button font-bold py-5 rounded-2xl text-lg relative z-10"
        {...springTap}
      >
        Continua →
      </motion.button>
    </div>
  )
}
