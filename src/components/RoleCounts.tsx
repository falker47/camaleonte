import { motion } from 'framer-motion'
import type { Player, Role } from '../store/types'
import { byHeight } from '../utils/byHeight'
import { RoleAvatar } from './RoleAvatar'

const ROLES: Role[] = ['civile', 'camaleonte', 'talpa']
const NAMES: Record<Role, [string, string]> = {
  civile: ['custode', 'custodi'],
  camaleonte: ['camaleonte', 'camaleonti'],
  talpa: ['talpa', 'talpe'],
}

/**
 * Who is still in game, by role: face and number, as in the lobby's role row. Only the
 * roles dealt in this manche; one with nobody left turns grey.
 */
export default function RoleCounts({ players, small = false }: {
  players: Player[]
  /** A little lower than the lobby's row, where the screen is busy (the round). */
  small?: boolean
}) {
  const roles = ROLES.filter(role => players.some(p => p.role === role))
  const face = small ? byHeight(1.875, 2.375) : byHeight(2.125, 2.5)
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${roles.length}, minmax(0, 1fr))` }}>
      {roles.map(role => {
        const left = players.filter(p => p.role === role && !p.eliminated).length
        return (
          <div
            key={role}
            className={`glass flex items-center justify-center gap-2 rounded-2xl transition-opacity ${left === 0 ? 'opacity-45' : ''}`}
            style={{ height: small ? byHeight(2.75, 4) : byHeight(3.25, 4.25) }}
          >
            <RoleAvatar
              role={role}
              ring={2}
              className={left === 0 ? 'grayscale' : ''}
              size={face}
            />
            <span className="font-bold tabular-nums text-white" style={{ fontSize: byHeight(1.375, 1.625) }} aria-hidden="true">
              {left}
            </span>
            <span className="sr-only">{left} {left === 1 ? NAMES[role][0] : NAMES[role][1]} in gioco</span>
          </div>
        )
      })}
    </div>
  )
}

/** "Restano in gioco" with the role counts, coming in last under an outcome (elimination, guess). */
export function PlayersLeft({ players }: { players: Player[] }) {
  return (
    <motion.div
      className="w-full max-w-xs relative z-10"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >
      <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">Restano in gioco</p>
      <RoleCounts players={players} />
    </motion.div>
  )
}
