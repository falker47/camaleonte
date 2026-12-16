import type { Player } from '../store/types'
import { MAX_CAMALEONTE, MAX_TALPE } from '../constants/gameConfig.js'

export function getSurvivalThreshold(totalPlayers: number): number {
  if (totalPlayers >= 9) return 4
  if (totalPlayers >= 6) return 3
  return 2
}

/**
 * The most impostors the Civili can still catch: one vote each, before the
 * players left fall to the threshold. With 6 players that is 3, not 4.
 */
export function getMaxImpostors(totalPlayers: number): number {
  return Math.max(0, totalPlayers - getSurvivalThreshold(totalPlayers))
}

/** [Camaleonti, Talpe] brought within the limits, the Camaleonti lowered first. */
export function clampRoleCounts(totalPlayers: number, camaleonti: number, talpe: number): [number, number] {
  const max = getMaxImpostors(totalPlayers)
  const clampedCamaleonti = Math.min(camaleonti, MAX_CAMALEONTE, Math.max(0, max - talpe))
  return [clampedCamaleonti, Math.min(talpe, MAX_TALPE, Math.max(0, max - clampedCamaleonti))]
}

export function checkWinCondition(players: Player[], totalPlayers: number): 'civilians' | 'last_two' | null {
  const active = players.filter(p => !p.eliminated)
  const activeImpostors = active.filter(p => p.role === 'camaleonte' || p.role === 'talpa')

  // Tutti gli impostori eliminati → civili vincono
  // (se un MW ha indovinato, i civili non prendono punti — gestito in calcFinalScores)
  if (activeImpostors.length === 0) return 'civilians'

  // Soglia dinamica: ultimi N giocatori con almeno 1 impostore → impostori sopravvissuti vincono
  const threshold = getSurvivalThreshold(totalPlayers)
  if (active.length <= threshold) return 'last_two'

  return null
}
