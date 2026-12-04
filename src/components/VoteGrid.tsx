import { motion } from 'framer-motion'
import type { Player } from '../store/types'
import { AVATAR_COLORS } from '../constants/avatarColors'
import { ROLE_BORDER_COLORS, ROLE_AVATAR_BG } from '../constants/roleColors'
import { springTap } from '../constants/animations'
import talpaAvatar from '../assets/brand/talpa-avatar.webp'
import camaleonteAvatar from '../assets/brand/camaleonte-avatar.webp'

interface Props {
  /** The players that can be voted (the tied ones in a re-vote or a draw). */
  players: Player[]
  /** Everyone in the game: number and colour follow the deal order, as in the round. */
  allPlayers: Player[]
  votes: Record<string, number>
  onVote?: (targetId: string) => void
  disabled?: boolean
  revealedIds?: string[]
  /** Draw result: the picked player stands out, the others fade. */
  pickedId?: string | null
  /** "choice": a single voter (the Eterno) picks one player, so no vote counts. */
  mode?: 'votes' | 'choice'
}

function Avatar({ player, index, revealed, size }: { player: Player; index: number; revealed: boolean; size: string }) {
  if (revealed) {
    return (
      <div className={`${size} rounded-full bg-gradient-to-br ${ROLE_AVATAR_BG[player.role]} flex items-center justify-center shrink-0 shadow-md`}>
        {player.role === 'camaleonte' ? (
          <img src={camaleonteAvatar} alt="" className="h-full w-full rounded-full" />
        ) : player.role === 'talpa' ? (
          <img src={talpaAvatar} alt="" className="h-full w-full rounded-full" />
        ) : (
          <span aria-hidden="true">😇</span>
        )}
      </div>
    )
  }
  return (
    <div className={`${size} rounded-full bg-gradient-to-br ${AVATAR_COLORS[index % AVATAR_COLORS.length]} flex items-center justify-center font-bold text-white shrink-0 shadow-md`}>
      {index + 1}
    </div>
  )
}

/** Line under the name; always takes its height so the cards never jump. */
function CardLabel({ text, tone, popKey }: { text: string | null; tone: 'muted' | 'soft' | 'strong'; popKey: string | number }) {
  if (!text) return <span className="h-7" aria-hidden="true" />
  return (
    <motion.span
      key={popKey}
      className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-bold tabular-nums ${
        tone === 'muted' ? 'text-slate-500' : tone === 'strong' ? 'bg-rose-500 text-white' : 'bg-rose-500/25 text-rose-100'
      }`}
      initial={tone === 'muted' ? false : { scale: 1.25 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
    >
      {text}
    </motion.span>
  )
}

/**
 * Re-vote and draw between tied players. Up to three players get tall cards
 * (a face-off), more fall back to the compact tiles of the round screen.
 */
export default function VoteGrid({ players, allPlayers, votes, onVote, disabled, revealedIds = [], pickedId = null, mode = 'votes' }: Props) {
  const maxVotes = Math.max(0, ...Object.values(votes))
  const compact = players.length > 3
  const cols = players.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
  const votable = Boolean(onVote) && !disabled && !pickedId

  return (
    <div className={`grid ${cols} ${compact ? 'gap-2' : 'gap-3'} w-full`}>
      {players.map(player => {
        const index = allPlayers.indexOf(player)
        const voteCount = votes[player.id] ?? 0
        const isLeading = voteCount > 0 && voteCount === maxVotes
        const isRevealed = revealedIds.includes(player.id)
        const isPicked = pickedId === player.id
        const faded = pickedId !== null && !isPicked

        const stateClasses = isPicked
          ? 'ring-2 ring-rose-400 bg-rose-500/10 shadow-[0_12px_32px_rgba(244,63,94,0.25)]'
          : isLeading
            ? 'ring-2 ring-rose-400/70 bg-rose-500/[0.08] shadow-[0_10px_28px_rgba(244,63,94,0.18)]'
            : voteCount > 0
              ? 'ring-1 ring-rose-400/35'
              : votable ? 'hover:border-white/15' : ''

        return (
          <motion.button
            key={player.id}
            type="button"
            onClick={() => votable && onVote?.(player.id)}
            disabled={!votable}
            aria-label={`${onVote && !pickedId ? 'Vota ' : ''}${player.name}${voteCount > 0 ? `, ${voteCount} ${voteCount === 1 ? 'voto' : 'voti'}` : ''}`}
            className={`relative glass rounded-2xl transition-[box-shadow,background-color,opacity] ${isRevealed ? ROLE_BORDER_COLORS[player.role] : ''} ${stateClasses} ${
              compact
                ? 'flex items-center gap-2.5 px-3 py-3 text-left'
                : 'flex flex-col items-center gap-2.5 px-2 pt-5 pb-4 text-center min-h-[148px]'
            } ${votable ? '' : 'cursor-default'}`}
            animate={{ opacity: faded ? 0.4 : 1, scale: isPicked ? 1.04 : 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            {...(votable ? { whileHover: springTap.whileHover, whileTap: springTap.whileTap } : {})}
          >
            <Avatar
              player={player}
              index={index}
              revealed={isRevealed}
              size={compact ? 'w-8 h-8 text-sm' : players.length === 3 ? 'w-12 h-12 text-lg' : 'w-14 h-14 text-xl'}
            />

            <span className={`text-white ${compact ? 'text-sm font-semibold flex-1 min-w-0 truncate' : 'font-bold text-base leading-tight line-clamp-2 break-words w-full'}`}>
              {player.name}
            </span>

            {compact ? (
              voteCount > 0 && (
                <motion.span
                  key={voteCount}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center ring-2 ring-slate-950"
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                >
                  {voteCount}
                </motion.span>
              )
            ) : (
              <CardLabel
                text={isPicked
                  ? 'Estratto'
                  : pickedId || !onVote
                    ? null
                    : mode === 'choice'
                      ? (voteCount > 0 ? 'Scelto' : null)
                      : `${voteCount} ${voteCount === 1 ? 'voto' : 'voti'}`}
                tone={isPicked || (isLeading && mode === 'choice') ? 'strong' : voteCount === 0 ? 'muted' : isLeading ? 'strong' : 'soft'}
                popKey={isPicked ? 'picked' : voteCount}
              />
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
