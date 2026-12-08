import { motion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import PrivacyReveal from '../components/PrivacyReveal'
import { formatMancheProgress } from '../utils/gameDuration'

export default function DealScreen() {
  const players = useGameStore(s => s.players)
  const dealIndex = useGameStore(s => s.dealIndex)
  const manche = useGameStore(s => s.manche)
  const config = useGameStore(s => s.config)
  const advanceDeal = useGameStore(s => s.advanceDeal)
  const privacyEpoch = useGameStore(s => s.privacyEpoch)
  const category = useGameStore(s => s.wordPair?.category)

  const current = players[dealIndex]
  const total = players.length

  const opponentName = current?.specialRole === 'duellante' && current.duelOpponentId
    ? players.find(p => p.id === current.duelOpponentId)?.name
    : undefined

  if (!current) return null

  return (
    <div className="flex flex-col items-center flex-1 px-5 pt-14 pb-6 gap-6">
      <p className="text-teal-400/80 text-xs font-semibold">{formatMancheProgress(manche, players.length, config.duration)}</p>

      {/* Deal progress: the text under the name says the same for screen readers */}
      <div className="flex items-center gap-2" aria-hidden="true">
        <div className="flex gap-1.5">
          {players.map((_, i) => (
            <motion.div
              key={i}
              animate={{
                width: i === dealIndex ? 24 : 16,
                backgroundColor: i < dealIndex ? '#5eead4' : i === dealIndex ? '#ffffff' : 'rgba(255,255,255,0.1)',
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="h-1.5 rounded-full"
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col items-center gap-1">
        <p className="text-slate-400 text-sm">Passa il telefono a</p>
        <h2 className="text-3xl font-black text-white">{current.name}</h2>
        <p className="text-slate-400 text-xs">Giocatore {dealIndex + 1} di {total}</p>
      </div>

      <PrivacyReveal
        key={`${current.id}-${privacyEpoch}`}
        playerName={current.name}
        word={current.word}
        role={current.role}
        specialRole={current.specialRole}
        specialRoleExtra={opponentName}
        category={config.categoryHint ? category : undefined}
        onDone={advanceDeal}
        isLast={dealIndex === total - 1}
      />
    </div>
  )
}
