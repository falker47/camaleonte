import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { addVote, undoLastVote } from '../store/gameSnapshot'
import { AVATAR_COLORS } from '../constants/avatarColors'
import { springTap } from '../constants/animations'
import { ROLE_BORDER_COLORS } from '../constants/roleColors'
import { getSurvivalThreshold } from '../utils/winCondition'
import { formatMancheProgress } from '../utils/gameDuration'
import { vibrate } from '../utils/vibrate'
import LastChanceOverlay from '../components/LastChanceOverlay'
import DiscussionTimer from '../components/DiscussionTimer'
import { VoteCorrections } from '../components/VoteGrid'
import RoleCounts from '../components/RoleCounts'
import { RoleAvatar } from '../components/RoleAvatar'
import { byHeight } from '../utils/byHeight'

// Player cards: from 44px on a short phone; on a tall one they share the free height, up to a limit.
const CARD = byHeight(2.75, 3.75)
const CARD_MAX = byHeight(3.5, 5)
const BADGE = byHeight(1.75, 2.25)

export default function RoundScreen() {
  const players = useGameStore(s => s.players)
  const turno = useGameStore(s => s.turno)
  const manche = useGameStore(s => s.manche)
  const config = useGameStore(s => s.config)
  const goTo = useGameStore(s => s.goTo)
  const castVote = useGameStore(s => s.castVote)
  const voteSession = useGameStore(s => s.voteSession)
  const setVoteSession = useGameStore(s => s.setVoteSession)
  const oracoloRevealedIds = useGameStore(s => s.oracoloRevealedIds)

  const active = players.filter(p => !p.eliminated)
  // Clues follow the deal order: the first player still in game always starts.
  const starter = active[0]
  const eliminatedEterno = players.find(p => p.eliminated && p.specialRole === 'eterno')
  const voterCount = active.length + (eliminatedEterno ? 1 : 0)
  const { votes, voteHistory } = voteSession
  const totalVotesCast = Object.values(votes).reduce((sum, count) => sum + count, 0)
  const votersLeft = voterCount - totalVotesCast
  const allVoted = totalVotesCast >= voterCount

  const isLastChance = active.length === getSurvivalThreshold(players.length) + 1
  const [showOverlay, setShowOverlay] = useState(isLastChance)
  const dismissOverlay = useCallback(() => setShowOverlay(false), [])

  const handleVote = (targetId: string) => {
    if (votersLeft <= 0) return
    vibrate()
    setVoteSession(session => addVote(session, targetId))
  }

  const resolveVotes = () => {
    if (!allVoted) return

    const maxVotes = Math.max(0, ...Object.values(votes))
    const tied = Object.entries(votes)
      .filter(([, count]) => count === maxVotes)
      .map(([id]) => id)

    if (tied.length <= 1) {
      castVote(votes)
      return
    }

    // The normal vote stays on this screen; only a tie needs the dedicated re-vote flow.
    goTo('vote')
    setVoteSession({
      tieBreakIds: tied,
      pendingDrawIds: null,
      randomPickId: null,
      votes: {},
      voteHistory: [],
    })
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <AnimatePresence>
        {showOverlay && <LastChanceOverlay onDismiss={dismissOverlay} />}
      </AnimatePresence>

      <div
        className="flex flex-col flex-1 min-h-0 px-5 overflow-y-auto"
        style={{ gap: byHeight(0.625, 1.25), paddingTop: byHeight(0.75, 1.5), paddingBottom: byHeight(0.5, 1) }}
      >
      <div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-teal-400/80 text-xs font-semibold mb-1">{formatMancheProgress(manche, players.length, config.duration)}</p>
            <h2 className="text-2xl font-black text-white">Turno {turno}</h2>
          </div>
          <DiscussionTimer />
        </div>
        {starter && (
          <p className="mt-1 text-sm text-slate-400">
            Inizia <span className="font-bold text-white">{starter.name}</span>, poi un indizio a testa seguendo i numeri
          </p>
        )}
      </div>

      {turno === 1 && players.some(p => p.specialRole === 'romeo' || p.specialRole === 'giulietta') && (
        <div className="glass rounded-xl px-4 py-3 border border-pink-400/20">
          <p className="text-pink-400 text-sm font-semibold">💕 Romeo e Giulietta sono in gioco!</p>
          <p className="text-slate-400 text-xs mt-1">Due giocatori sono legati: se uno cade, cade anche l'altro.</p>
        </div>
      )}

      {active.some(p => p.specialRole === 'riccio') && isLastChance && (
        <div className="glass rounded-xl px-4 py-3 border border-yellow-400/20">
          <p className="text-yellow-400 text-sm font-semibold">🦔 Il Riccio potrebbe ribaltare tutto!</p>
          <p className="text-slate-400 text-xs mt-1">Se eliminato, potrà trascinare un altro giocatore con sé.</p>
        </div>
      )}

      {isLastChance && (
        <div
          className="relative shrink-0 overflow-hidden rounded-2xl px-4 py-3.5"
          style={{
            background: 'linear-gradient(135deg, rgba(127,29,29,0.18), rgba(76,5,25,0.12))',
            border: '1px solid rgba(251,113,133,0.28)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.035)',
          }}
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-rose-300/25 bg-rose-400/10">
              <svg className="h-5 w-5 text-rose-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div>
              <p className="text-rose-300 font-bold text-[13px]">Ultima possibilità</p>
              <p className="text-rose-200/65 text-[11px]">Un voto sbagliato e vincono gli impostori</p>
            </div>
          </div>
        </div>
      )}

      <RoleCounts players={players} small />

      {/* Everyone in deal order: who is in game is a card to vote, who is out keeps
          their place, quiet, with the face of the role it turned out to be. */}
      <div className="flex flex-1 flex-col">
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2.5">
          <span className={`inline-flex min-h-11 items-center justify-center rounded-full border px-4 py-2 text-sm font-bold ${
            allVoted
              ? 'border-rose-400/30 bg-rose-500/10 text-rose-200'
              : 'border-white/10 bg-white/[0.035] text-slate-300'
          }`}>
            {totalVotesCast} / {voterCount} voti
          </span>
          <VoteCorrections
            hasVotes={voteHistory.length > 0}
            onUndo={() => setVoteSession(undoLastVote)}
            onReset={() => setVoteSession({ votes: {}, voteHistory: [] })}
          />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-1.5">
          {players.map((player, index) => {
            if (player.eliminated) {
              const eterno = player.specialRole === 'eterno'
              return (
                <div
                  key={player.id}
                  className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-white/[0.06] bg-black/20 px-3"
                  style={{ minHeight: CARD, maxHeight: CARD_MAX }}
                >
                  <RoleAvatar role={player.role} className="opacity-80" style={{ width: BADGE, height: BADGE }} />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-sm font-medium text-slate-400">{player.name}</span>
                    <span className={`block truncate text-[11px] ${eterno ? 'text-cyan-400/80' : 'text-slate-500'}`}>
                      {eterno ? '🎐 vota ancora' : 'fuori'}
                    </span>
                  </span>
                </div>
              )
            }
            const isRevealed = oracoloRevealedIds.includes(player.id)
            const voteCount = votes[player.id] ?? 0
            return (
              <motion.button
                key={player.id}
                type="button"
                onClick={() => handleVote(player.id)}
                disabled={allVoted}
                aria-label={`Vota ${player.name}${voteCount > 0 ? `, ${voteCount} ${voteCount === 1 ? 'voto' : 'voti'}` : ''}`}
                className={`relative flex min-w-0 items-center gap-2.5 glass rounded-2xl px-3 text-left transition-all ${isRevealed ? ROLE_BORDER_COLORS[player.role] : ''} ${voteCount > 0 ? 'ring-1 ring-rose-400/50 bg-rose-500/[0.06]' : 'hover:border-white/15'}`}
                style={{ minHeight: CARD, maxHeight: CARD_MAX }}
                {...(!allVoted ? springTap : {})}
              >
                {isRevealed ? (
                  <RoleAvatar role={player.role} style={{ width: BADGE, height: BADGE }} />
                ) : (
                  <div
                    className={`rounded-full bg-gradient-to-br ${AVATAR_COLORS[index % AVATAR_COLORS.length]} flex items-center justify-center text-sm font-bold text-white shrink-0`}
                    style={{ width: BADGE, height: BADGE }}
                  >
                    {index + 1}
                  </div>
                )}
                <span className="text-white font-medium flex-1 min-w-0 truncate">{player.name}</span>
                {/* On the corner, so the name keeps the whole width of the card */}
                {voteCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center">
                    {voteCount}
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
      </div>

      </div>

      {/* Always in view, as in the result: the grid scrolls, the confirm stays under the thumb. */}
      <div className="shrink-0 px-5 pt-3" style={{ paddingBottom: byHeight(1, 1.5) }}>
        <p className={`text-sm text-center mb-3 ${isLastChance ? 'text-red-400/70' : 'text-slate-400'}`}>
          {allVoted
            ? 'Votazione completa — conferma per continuare'
            : isLastChance
              ? 'Scegliete bene — toccate un giocatore per votarlo'
              : 'Dopo gli indizi, toccate un giocatore per assegnare ciascun voto'}
        </p>
        <motion.button
          onClick={resolveVotes}
          disabled={!allVoted}
          style={{ paddingBlock: byHeight(1, 1.25) }}
          className={`w-full font-bold rounded-2xl text-lg transition-all ${
            allVoted
              ? 'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white shadow-[0_8px_32px_rgba(244,63,94,0.3)]'
              : 'bg-white/5 text-slate-500 cursor-not-allowed border border-white/5'
          }`}
          {...(allVoted ? springTap : {})}
        >
          Conferma votazione
        </motion.button>
      </div>
    </div>
  )
}
