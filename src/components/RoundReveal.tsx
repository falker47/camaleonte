import { motion } from 'framer-motion'
import { useGameStore } from '../store/gameStore'
import type { Player } from '../store/types'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'

function getOutcome(player: Player, guessedIds: string[]): { text: string; className: string } {
  if (player.role === 'camaleonte') {
    if (guessedIds.includes(player.id)) return { text: 'ha indovinato la parola', className: 'text-emerald-300' }
    return player.eliminated
      ? { text: 'eliminato', className: 'text-slate-400' }
      : { text: 'sopravvissuto', className: 'text-teal-200' }
  }
  return player.eliminated
    ? { text: 'eliminata', className: 'text-slate-400' }
    : { text: 'sopravvissuta', className: 'text-orange-200' }
}

/** End-of-manche unmasking: the secret words first, then who the impostors were. */
export default function RoundReveal({ title, className = '' }: { title: string; className?: string }) {
  const players = useGameStore(s => s.players)
  const wordPair = useGameStore(s => s.wordPair)
  const camaleonteCorrectIds = useGameStore(s => s.camaleonteCorrectIds)

  if (!wordPair) return null

  const camaleonti = players.filter(p => p.role === 'camaleonte')
  const talpe = players.filter(p => p.role === 'talpa')
  const talpaWords = [...new Set(talpe.map(p => p.word).filter((w): w is string => w !== null))]
  const impostors = [...camaleonti, ...talpe]

  return (
    <motion.section
      aria-label={title}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.35, ease: 'easeOut' }}
      className={`rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3.5 ${className}`}
    >
      <h3 className="text-white text-base font-black">{title}</h3>

      <div className="mt-2.5 flex items-stretch gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-indigo-300 text-xs font-semibold">Parola dei civili</p>
          <p className="text-white text-xl font-black leading-tight break-words">{wordPair.wordA}</p>
        </div>
        {talpaWords.length > 0 && (
          <>
            <div className="w-px bg-white/10" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-orange-300 text-xs font-semibold">
                {talpaWords.length > 1 ? 'Parole delle Talpe' : 'Parola della Talpa'}
              </p>
              {talpaWords.map(word => (
                <p key={word} className="text-white text-xl font-black leading-tight break-words">{word}</p>
              ))}
            </div>
          </>
        )}
      </div>

      {impostors.length > 0 && (
        <ul className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2.5">
          {impostors.map(player => {
            const isCamaleonte = player.role === 'camaleonte'
            const outcome = getOutcome(player, camaleonteCorrectIds)
            return (
              <li key={player.id} className="flex items-center gap-3">
                <img
                  src={isCamaleonte ? camaleonteAvatar : talpaAvatar}
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-white font-bold truncate">{player.name}</p>
                  <p className="text-xs">
                    <span className={`font-semibold ${isCamaleonte ? 'text-teal-300' : 'text-orange-300'}`}>
                      {isCamaleonte ? 'Il Camaleonte' : 'La Talpa'}
                    </span>
                    <span className={outcome.className}> · {outcome.text}</span>
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </motion.section>
  )
}
