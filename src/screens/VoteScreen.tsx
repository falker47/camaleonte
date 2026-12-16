import { motion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import { addVote, isTieBreakInProgress, undoLastVote } from '../store/gameSnapshot'
import type { Player } from '../store/types'
import VoteGrid, { VoteCorrections } from '../components/VoteGrid'
import BackButton from '../components/BackButton'
import { vibrate } from '../utils/vibrate'
import { useSettled } from '../hooks/useSettled'
import { springTap } from '../constants/animations'

export default function VoteScreen() {
  const players = useGameStore(s => s.players)
  const castVote = useGameStore(s => s.castVote)
  const goTo = useGameStore(s => s.goTo)

  const oracoloRevealedIds = useGameStore(s => s.oracoloRevealedIds)
  const voteSession = useGameStore(s => s.voteSession)
  const setVoteSession = useGameStore(s => s.setVoteSession)

  const active = players.filter(p => !p.eliminated)
  const eterno = players.find(p => p.specialRole === 'eterno') ?? null
  const eliminatedEterno = eterno?.eliminated ? eterno : null

  const {
    votes,
    voteHistory,
    tieBreakIds: tieBreak,
    pendingDrawIds,
    randomPickId,
  } = voteSession

  const isEternoDecision = tieBreak !== null && eterno !== null
  const voterCount = isEternoDecision ? 1 : active.length + (eliminatedEterno ? 1 : 0)

  const pendingDraw = pendingDrawIds
    ? pendingDrawIds
        .map(id => active.find(player => player.id === id))
        .filter((player): player is Player => player !== undefined)
    : null
  const randomPick = randomPickId
    ? active.find(player => player.id === randomPickId) ?? null
    : null

  const totalVotesCast = Object.values(votes).reduce((a, b) => a + b, 0)
  const votersLeft = voterCount - totalVotesCast
  const allVoted = totalVotesCast >= voterCount

  const handleVote = (targetId: string) => {
    if (votersLeft <= 0) return
    vibrate()
    setVoteSession(session => addVote(session, targetId))
  }

  const resolveVotes = () => {
    if (!settled) return
    const maxVotes = Math.max(...Object.values(votes))
    const tied = Object.entries(votes)
      .filter(([, v]) => v === maxVotes)
      .map(([id]) => id)

    if (tied.length <= 1) {
      castVote(votes)
      return
    }

    // First tie → re-vote among tied players
    if (!tieBreak) {
      setVoteSession({
        tieBreakIds: tied,
        votes: {},
        voteHistory: [],
      })
      return
    } else {
      // Second tie → go to random draw
      const tiedPlayers = tied
        .map(id => active.find(p => p.id === id))
        .filter((p): p is Player => p !== undefined)
      if (tiedPlayers.length === 0) return
      setVoteSession({
        pendingDrawIds: tiedPlayers.map(player => player.id),
        randomPickId: null,
        votes: {},
        voteHistory: [],
      })
    }
  }

  const handleDraw = () => {
    if (!settled) return
    if (!pendingDraw || pendingDraw.length === 0) return
    const arr = new Uint32Array(1)
    crypto.getRandomValues(arr)
    const idx = arr[0] % pendingDraw.length
    setVoteSession({ randomPickId: pendingDraw[idx].id })
  }

  const handleDrawConfirm = () => {
    if (!settled || !randomPick) return
    castVote({ [randomPick.id]: 1 })
  }

  const tiePlayers = tieBreak
    ? active.filter(p => tieBreak.includes(p.id))
    : null

  const phase = randomPick ? 'picked' : pendingDraw ? 'draw' : isEternoDecision ? 'eterno' : tieBreak ? 'tie' : 'vote'
  // The action button changes meaning in the same spot: ignore taps for a moment after each change.
  const settled = useSettled(phase)
  const shownPlayers = phase === 'picked' || phase === 'draw' ? pendingDraw! : tiePlayers ?? active
  const title = {
    picked: 'Sorteggio',
    draw: 'Ancora pareggio',
    eterno: "L'Eterno decide",
    tie: 'Pareggio!',
    vote: 'Chi eliminare?',
  }[phase]
  const isVoting = phase === 'tie' || phase === 'eterno' || phase === 'vote'
  const hint = phase === 'draw'
    ? 'Il sorteggio è definitivo.'
    : phase === 'eterno'
      ? (allVoted ? 'Scelta fatta — conferma per continuare' : `${eterno!.name} tocca chi eliminare`)
      : phase === 'picked'
        ? null
        : (allVoted ? 'Votazione completa — conferma per continuare' : 'Toccate un giocatore per assegnare ciascun voto')

  return (
    <div className="flex flex-col flex-1 min-h-0 px-5 py-6 gap-5 overflow-y-auto">
      {/* Header: what happened and what to do, in one place */}
      <div className="flex items-start gap-3">
        {!isTieBreakInProgress(voteSession) && <BackButton onClick={() => goTo('round')} />}
        <div className="flex-1">
          <h2 className="text-2xl font-black text-white">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {phase === 'tie' && <>Si rivota solo tra <Names players={shownPlayers} /></>}
            {phase === 'eterno' && <>Passate il telefono a <span className="font-bold text-cyan-300">{eterno!.name}</span>, l'Eterno: sceglie chi eliminare tra <Names players={shownPlayers} /></>}
            {phase === 'draw' && <>Di nuovo pari tra <Names players={shownPlayers} />: decide il caso</>}
            {phase === 'picked' && <>Il caso ha scelto <span className="font-bold text-white">{randomPick!.name}</span></>}
            {phase === 'vote' && 'Dopo gli indizi, ogni giocatore vota chi eliminare'}
          </p>
        </div>
      </div>

      {/* The face-off sits in the middle of the free space; on short phones it simply follows the header. */}
      <div className="flex flex-1 flex-col justify-center gap-5">
      {/* Counter and corrections: the same row as in the round */}
      {isVoting && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className={`inline-flex min-h-11 items-center justify-center rounded-full border px-4 py-2 text-sm font-bold ${
            allVoted
              ? 'border-rose-400/30 bg-rose-500/10 text-rose-200'
              : 'border-white/10 bg-white/[0.035] text-slate-300'
          }`}>
            {isEternoDecision ? (allVoted ? 'Scelta fatta' : '1 sola scelta') : `${totalVotesCast} / ${voterCount} voti`}
          </span>
          <VoteCorrections
            hasVotes={voteHistory.length > 0}
            onUndo={() => setVoteSession(undoLastVote)}
            onReset={() => setVoteSession({ votes: {}, voteHistory: [] })}
          />
        </div>
      )}

      {/* Eterno eliminated: still casts one vote in ordinary voting. */}
      {phase === 'vote' && eliminatedEterno && (
        <div className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5"
          style={{ background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)' }}>
          <span className="text-lg">🎐</span>
          <div>
            <p className="text-cyan-400 font-bold text-[13px]">
              {eliminatedEterno.name} vota ancora
            </p>
            <p className="text-cyan-400/60 text-[11px]">
              L'Eterno conserva 1 voto
            </p>
          </div>
        </div>
      )}

      <VoteGrid
        players={shownPlayers}
        allPlayers={players}
        votes={isVoting ? votes : {}}
        onVote={isVoting ? handleVote : undefined}
        disabled={votersLeft <= 0}
        revealedIds={oracoloRevealedIds}
        pickedId={randomPick?.id ?? null}
        mode={isEternoDecision ? 'choice' : 'votes'}
      />
      </div>

      {/* Action within thumb reach, as in the round */}
      <div>
        {hint && <p className="text-sm text-center mb-4 text-slate-400">{hint}</p>}
        {phase === 'draw' ? (
          <motion.button
            onClick={handleDraw}
            className="w-full py-5 rounded-2xl font-bold text-lg bg-teal-500 hover:bg-teal-400 active:bg-teal-600 text-black transition-colors shadow-[0_8px_32px_rgba(20,184,166,0.3)]"
            {...springTap}
          >
            Sorteggia
          </motion.button>
        ) : phase === 'picked' ? (
          <motion.button
            onClick={handleDrawConfirm}
            className="w-full py-5 rounded-2xl font-bold text-lg bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white transition-colors shadow-[0_8px_32px_rgba(244,63,94,0.3)]"
            {...springTap}
          >
            Continua
          </motion.button>
        ) : (
          <motion.button
            onClick={resolveVotes}
            disabled={!allVoted}
            className={`w-full font-bold py-5 rounded-2xl text-lg transition-all ${
              allVoted
                ? 'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white shadow-[0_8px_32px_rgba(244,63,94,0.3)]'
                : 'bg-white/5 text-slate-500 cursor-not-allowed border border-white/5'
            }`}
            {...(allVoted ? springTap : {})}
          >
            {isEternoDecision ? 'Conferma scelta' : tieBreak ? 'Conferma eliminazione' : 'Elimina chi ha più voti'}
          </motion.button>
        )}
      </div>
    </div>
  )
}

/** "Bruno e Dario", "Anna, Bruno e Dario": names in bold, Italian list. */
function Names({ players }: { players: Player[] }) {
  return (
    <>
      {players.map((player, i) => (
        <span key={player.id}>
          {i > 0 && (i === players.length - 1 ? ' e ' : ', ')}
          <span className="font-bold text-white">{player.name}</span>
        </span>
      ))}
    </>
  )
}
