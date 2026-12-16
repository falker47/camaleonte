import { useState, type CSSProperties } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { getSurvivalThreshold } from '../utils/winCondition'
import { getRoundOutcomeKind, type RoundOutcomeKind } from '../utils/roundReveal'
import Particles from '../components/Particles'
import ConfirmDialog from '../components/ConfirmDialog'
import RoundReveal from '../components/RoundReveal'
import OutcomeHeader from '../components/OutcomeHeader'
import { BUNTING_COLORS } from '../components/HomeDecorations'
import { useAnimatedValue } from '../hooks/useAnimatedValue'
import { springTap } from '../constants/animations'
import { formatMancheProgress } from '../utils/gameDuration'
import { BUFFONE_BONUS_POINTS, CAMALEONTE_GUESS_POINTS, CAMALEONTE_SURVIVAL_POINTS, DUELLANTE_TRANSFER_POINTS, MAX_TALPA_PARTIAL_POINTS, TALPA_WIN_POINTS, getCivileWinPoints } from '../constants/gameConfig'

function AnimatedScore({ value }: { value: number }) {
  const displayValue = useAnimatedValue(value)
  return <span>{displayValue} pt</span>
}

// Same jungle card for every outcome: only the top light, particles and mascots change.
const OUTCOME_STYLE: Record<RoundOutcomeKind, { glow: string; accent: string; flash: string; burst: string[]; fall: string[] }> = {
  civili: {
    glow: 'rgba(167, 139, 250, 0.22)',
    accent: 'text-indigo-200',
    flash: 'bg-teal-300',
    burst: BUNTING_COLORS,
    fall: BUNTING_COLORS,
  },
  camaleonte: {
    glow: 'rgba(45, 212, 191, 0.3)',
    accent: 'text-teal-200',
    flash: 'bg-teal-400',
    burst: ['#2dd4bf', '#14b8a6', '#0d9488'],
    fall: ['#2dd4bf', '#5eead4', '#99f6e4'],
  },
  talpa: {
    glow: 'rgba(251, 146, 60, 0.28)',
    accent: 'text-orange-200',
    flash: 'bg-orange-500',
    burst: ['#ea580c', '#c2410c', '#9a3412'],
    fall: ['#fb923c', '#ea580c', '#fdba74'],
  },
  impostori: {
    glow: 'rgba(251, 191, 36, 0.24)',
    accent: 'text-amber-100',
    flash: 'bg-amber-500',
    burst: ['#14b8a6', '#ea580c', '#0d9488', '#c2410c'],
    fall: ['#2dd4bf', '#fb923c', '#5eead4', '#fdba74'],
  },
}

export default function ResultScreen() {
  const reduceMotion = useReducedMotion()
  const players = useGameStore(s => s.players)
  const winner = useGameStore(s => s.winner)
  const camaleonteCorrectIds = useGameStore(s => s.camaleonteCorrectIds)
  const scores = useGameStore(s => s.scores)
  const manche = useGameStore(s => s.manche)
  const resetGame = useGameStore(s => s.resetGame)
  const rematch = useGameStore(s => s.rematch)
  const resetScores = useGameStore(s => s.resetScores)

  const config = useGameStore(s => s.config)
  const hasCamaleonte = config.camaleonteCount > 0
  const hasTalpa = config.talpaCount > 0
  const civileWinPoints = getCivileWinPoints(players)
  const mancheProgress = formatMancheProgress(manche, players.length, config.duration)

  const [showLegend, setShowLegend] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)

  const poisoned = camaleonteCorrectIds.length > 0
  const kind = getRoundOutcomeKind(players, winner, camaleonteCorrectIds, config)
  const OUTCOME_TEXT: Record<RoundOutcomeKind, { title: string; text: string }> = {
    civili: { title: 'I Custodi vincono!', text: 'Tutti gli impostori sono stati eliminati.' },
    camaleonte: { title: 'Il Camaleonte vince!', text: poisoned ? 'Ha indovinato la parola dei Custodi.' : 'È sopravvissuto fino alla fine.' },
    talpa: { title: 'La Talpa vince!', text: 'È sopravvissuta fino alla fine.' },
    impostori: {
      title: 'Gli impostori vincono!',
      text: poisoned ? 'La Talpa è sopravvissuta e il Camaleonte ha indovinato la parola.' : 'Sono sopravvissuti fino alla fine.',
    },
  }
  const outcomeStyle = kind ? OUTCOME_STYLE[kind] : null

  // Leaderboard sorted by cumulative score
  const leaderboard = Object.entries(scores)
    .sort(([, a], [, b]) => b - a)
  const hasScoreHistory = leaderboard.length > 0

  return (
    <div className="relative flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Confetti / Particles */}
      {outcomeStyle && (
        <>
          <Particles count={20} colors={outcomeStyle.burst} style="burst" origin="center" />
          <Particles count={15} colors={outcomeStyle.fall} style="fall" origin="top" />
          {!reduceMotion && (
            <motion.div
              className={`absolute inset-0 ${outcomeStyle.flash} pointer-events-none z-40`}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.15, 0] }}
              transition={{ duration: 0.6 }}
            />
          )}
        </>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-6 flex flex-col gap-3">
        <p className="text-center text-slate-400 text-xs font-semibold">{mancheProgress}</p>

      {/* Outcome and unmasking: one card, always open */}
      <motion.section
        aria-label="Esito della manche"
        className="jungle-card shrink-0 rounded-2xl"
        style={outcomeStyle ? ({ '--jungle-glow': outcomeStyle.glow } as CSSProperties) : undefined}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      >
        {kind && outcomeStyle && (
          <OutcomeHeader
            kind={kind}
            title={OUTCOME_TEXT[kind].title}
            text={OUTCOME_TEXT[kind].text}
            accentClass={outcomeStyle.accent}
            camaleonti={players.filter(p => p.role === 'camaleonte').length}
            talpe={players.filter(p => p.role === 'talpa').length}
          />
        )}
        <RoundReveal className="p-3" />
      </motion.section>

      {/* Leaderboard (cumulative) */}
      {hasScoreHistory && (
        <div className="mt-2">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Classifica generale
            </p>
            {confirmReset ? (
              // 32 px buttons in the 16 px row: they reach into the gaps above and below without covering anything.
              <div className="-my-2 flex items-center gap-3">
                <span className="text-rose-400 text-xs">Sicuro?</span>
                <button
                  onClick={() => { resetScores(); setConfirmReset(false) }}
                  className="h-8 px-4 text-sm bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 font-semibold rounded-lg transition-colors"
                >
                  Sì
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="h-8 px-4 text-sm bg-white/5 text-slate-400 hover:bg-white/10 rounded-lg transition-colors"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmReset(true)}
                className="-my-2.5 -mr-2 rounded-lg px-2 py-2.5 text-xs text-slate-400 hover:text-rose-400 transition-colors"
              >
                Azzera punteggi
              </button>
            )}
          </div>
          <div className="glass-strong rounded-2xl overflow-hidden">
            {leaderboard.map(([name, total], i) => {
              const rank = 1 + leaderboard.filter(([, score]) => score > total).length
              const isFirst = rank === 1 && total > 0
              return (
                <motion.div
                  key={name}
                  layout
                  className={`flex items-center justify-between px-3 py-2.5 ${
                    i < leaderboard.length - 1 ? 'border-b border-white/8' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-6 text-center font-bold text-sm ${
                      isFirst ? 'text-amber-400' : 'text-slate-400'
                    }`}>
                      {isFirst ? '👑' : `${rank}`}
                    </span>
                    <span className="text-white font-medium text-sm">{name}</span>
                  </div>
                  <span className={`font-bold text-sm ${
                    isFirst ? 'text-amber-400' : total < 0 ? 'text-rose-400' : 'text-white'
                  }`}>
                    <AnimatedScore value={total} />
                  </span>
                </motion.div>
              )
            })}
          </div>
        </div>
      )}

      {/* Points legend (collapsible) */}
      <div className="shrink-0 rounded-xl overflow-hidden bg-teal-400/[0.07] border border-teal-400/25">
        <button
          type="button"
          aria-expanded={showLegend}
          onClick={() => setShowLegend(v => !v)}
          className="w-full min-h-11 flex items-center justify-between px-3 py-2.5 text-slate-200 text-sm font-semibold"
        >
          <span>ℹ Come funzionano i punteggi?</span>
          <motion.span
            animate={{ rotate: showLegend ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            ▾
          </motion.span>
        </button>
        <AnimatePresence>
          {showLegend && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-3 flex flex-col gap-2.5 text-xs">
                <div className="text-slate-400">
                  🎯 Soglia sopravvivenza: <span className="text-white font-semibold">ultimi {getSurvivalThreshold(players.length)}</span>
                </div>
                <div>
                  <div className="text-indigo-400 font-semibold">Custode — {civileWinPoints}{'\u00A0'}pt</div>
                  <div className="text-slate-400 mt-0.5">
                    {hasCamaleonte
                      ? `Se tutti gli impostori vengono eliminati (ma ${getCivileWinPoints(players, true)}\u00A0pt se il Camaleonte indovina)`
                      : 'Se tutti gli impostori vengono eliminati'}
                  </div>
                </div>
                {hasCamaleonte && (
                  <div>
                    <div className="text-teal-400 font-semibold">Il Camaleonte — {CAMALEONTE_SURVIVAL_POINTS}{'\u00A0'}pt sopravvive / {CAMALEONTE_GUESS_POINTS}{'\u00A0'}pt indovina</div>
                    <div className="text-slate-400 mt-0.5">Se eliminato, può tentare di indovinare la parola dei Custodi</div>
                  </div>
                )}
                {hasTalpa && (
                  <div>
                    <div className="text-orange-500 font-semibold">La Talpa — {TALPA_WIN_POINTS}{'\u00A0'}pt sopravvive</div>
                    <div className="text-slate-400 mt-0.5">Se eliminata: +1{'\u00A0'}pt per ogni Custode eliminato (max {MAX_TALPA_PARTIAL_POINTS}{'\u00A0'}pt)</div>
                  </div>
                )}
                {players.some(p => p.specialRole === 'buffone') && (
                  <div>
                    <div className="text-red-400 font-semibold">Il Buffone — +{BUFFONE_BONUS_POINTS}{'\u00A0'}pt bonus</div>
                    <div className="text-slate-400 mt-0.5">Se eliminato al primo turno di votazione</div>
                  </div>
                )}
                {players.some(p => p.specialRole === 'eterno') && (
                  <div>
                    <div className="text-cyan-400 font-semibold">L'Eterno — vota oltre l'eliminazione</div>
                    <div className="text-slate-400 mt-0.5">Vota anche dopo l'eliminazione; in caso di pareggio, decide chi eliminare.</div>
                  </div>
                )}
                {players.some(p => p.specialRole === 'duellante') && (
                  <div>
                    <div className="text-blue-400 font-semibold">I Duellanti — ±{DUELLANTE_TRANSFER_POINTS}{'\u00A0'}pt trasferimento</div>
                    <div className="text-slate-400 mt-0.5">Il primo dei due eliminato perde 1 pt, l'avversario ne guadagna 1. Pareggio se eliminati nello stesso turno.</div>
                  </div>
                )}
                {players.some(p => p.specialRole === 'romeo' || p.specialRole === 'giulietta') && (
                  <div>
                    <div className="text-rose-300 font-semibold">Romeo & Giulietta — legame fatale</div>
                    <div className="text-slate-400 mt-0.5">Due giocatori legati: se uno esce, esce anche l'altro.</div>
                  </div>
                )}
                {players.some(p => p.specialRole === 'riccio') && (
                  <div>
                    <div className="text-yellow-400 font-semibold">Il Riccio — colpo finale</div>
                    <div className="text-slate-400 mt-0.5">Se eliminato, sceglie un giocatore da trascinare con sé.</div>
                  </div>
                )}
                {players.some(p => p.specialRole === 'oracolo') && (
                  <div>
                    <div className="text-purple-400 font-semibold">L'Oracolo — rivelazione</div>
                    <div className="text-slate-400 mt-0.5">Se eliminato, svela il ruolo di un giocatore a sua scelta.</div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      </div>

      <div className="relative shrink-0 px-4 pt-2 pb-3 bg-slate-950/95">
        {/* Soft edge: the list slides under the buttons instead of being cut mid-line. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-full h-6 bg-gradient-to-t from-slate-950/95 to-transparent" />
        <motion.button
          onClick={rematch}
          className="w-full glass-button font-bold py-4 rounded-2xl text-lg"
          {...springTap}
        >
          Continua
        </motion.button>
        <motion.button
          onClick={() => setConfirmEnd(true)}
          className="w-full glass-button-secondary font-semibold py-2.5 rounded-xl text-sm mt-2"
          {...springTap}
        >
          Fine partita
        </motion.button>
      </div>

      <ConfirmDialog
        open={confirmEnd}
        title="Terminare la partita?"
        description="La classifica verrà cancellata e si tornerà alla Home."
        confirmLabel="Termina partita"
        onConfirm={() => { setConfirmEnd(false); resetGame() }}
        onCancel={() => setConfirmEnd(false)}
      />
    </div>
  )
}
