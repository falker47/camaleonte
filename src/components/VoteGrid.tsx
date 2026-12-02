import { motion, useReducedMotion } from 'framer-motion'
import type { Player } from '../store/types'
import { AVATAR_COLORS } from '../constants/avatarColors'
import { ROLE_BORDER_COLORS, ROLE_AVATAR_BG } from '../constants/roleColors'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'

interface Props {
  players: Player[]
  votes: Record<string, number>
  voterCount: number
  onVote: (targetId: string) => void
  disabled?: boolean
  revealedIds?: string[]
}

export default function VoteGrid({ players, votes, voterCount, onVote, disabled, revealedIds = [] }: Props) {
  const reduceMotion = useReducedMotion()
  const maxVotes = Math.max(0, ...Object.values(votes))

  return (
    <div className="grid grid-cols-2 gap-3 w-full">
      {players.map((player, idx) => {
        const voteCount = votes[player.id] ?? 0
        const pct = voterCount > 0 ? (voteCount / voterCount) * 100 : 0
        const isLeading = voteCount > 0 && voteCount === maxVotes
        const initial = player.name.charAt(0).toUpperCase()
        const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length]
        const isRevealed = revealedIds.includes(player.id)

        return (
          <motion.button
            key={player.id}
            onClick={() => !disabled && onVote(player.id)}
            className={`relative overflow-hidden rounded-2xl p-4 text-left min-h-[88px] flex items-center gap-3
              ${voteCount > 0
                ? isLeading
                  ? `glass ${isRevealed ? ROLE_BORDER_COLORS[player.role] : 'border-rose-400/60'} shadow-[0_0_20px_rgba(244,63,94,0.25)]`
                  : `glass ${isRevealed ? ROLE_BORDER_COLORS[player.role] : 'border-rose-500/30'}`
                : `glass ${isRevealed ? ROLE_BORDER_COLORS[player.role] : 'hover:border-white/15'}`
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
            whileTap={disabled ? {} : { scale: 0.95 }}
            animate={isLeading && !reduceMotion ? {
              boxShadow: [
                '0 0 16px rgba(244,63,94,0.2)',
                '0 0 24px rgba(244,63,94,0.4)',
                '0 0 16px rgba(244,63,94,0.2)',
              ],
            } : {}}
            transition={isLeading && !reduceMotion ? { duration: 1.5, repeat: Infinity } : { type: 'spring', stiffness: 400, damping: 25 }}
          >
            {/* Vote fill bar — from bottom */}
            {voteCount > 0 && (
              <motion.div
                className="absolute bottom-0 left-0 right-0 bg-rose-500/15"
                animate={{ height: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              />
            )}

            {/* Tap flash */}
            {voteCount > 0 && (
              <motion.div
                key={`flash-${voteCount}`}
                className="absolute inset-0 rounded-2xl bg-white/10 pointer-events-none"
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              />
            )}

            {/* Avatar — role icon if revealed, initial otherwise */}
            {isRevealed ? (
              <div className={`relative w-10 h-10 rounded-full bg-gradient-to-br ${ROLE_AVATAR_BG[player.role]} flex items-center justify-center shrink-0 shadow-md`}>
                {player.role === 'camaleonte' ? (
                  <img src={camaleonteAvatar} alt="" className="h-full w-full rounded-full" />
                ) : player.role === 'talpa' ? (
                  <img src={talpaAvatar} alt="" className="h-full w-full rounded-full" />
                ) : (
                  <span className="text-lg">😇</span>
                )}
              </div>
            ) : (
              <div className={`relative w-10 h-10 rounded-full bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-md`}>
                {initial}
              </div>
            )}

            {/* Name */}
            <span className="relative font-semibold text-white text-sm flex-1">
              {player.name}
            </span>

            {/* Vote badge */}
            {voteCount > 0 && (
              <motion.div
                key={voteCount}
                className={`relative w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  isLeading ? 'bg-rose-500 text-white' : 'bg-rose-500/30 text-rose-200'
                }`}
                initial={{ scale: 1.3 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              >
                {voteCount}
              </motion.div>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

interface CorrectionsProps {
  hasVotes: boolean
  onUndo: () => void
  onReset: () => void
}

/** Fixes a wrong tap: "Annulla" takes back the last vote, "Azzera" all of them. */
export function VoteCorrections({ hasVotes, onUndo, onReset }: CorrectionsProps) {
  if (!hasVotes) return null

  return (
    <>
      <button
        type="button"
        onClick={onUndo}
        aria-label="Annulla l'ultimo voto"
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-4 py-2 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-300/10"
      >
        <span aria-hidden="true">↶</span>
        Annulla
      </button>
      <button
        type="button"
        onClick={onReset}
        aria-label="Azzera tutti i voti"
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.06]"
      >
        Azzera
      </button>
    </>
  )
}
