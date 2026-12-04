import type { Screen } from './types'
import { useGameStore } from './gameStore'
import { reportAchievements, syncAchievements } from '../lib/playGames'
import { getMancheEndAchievements, getSpecialRoleGroups } from '../utils/achievements'

// A manche ends when play moves on to its result. Coming from Home instead is a
// saved game being restored, already counted when it was played.
const MANCHE_END_FROM: ReadonlySet<Screen> = new Set(['elimination', 'camaleonte_guess', 'oracolo_reveal'])

let started = false

/**
 * Play Games achievements tied to the end of a manche. The other ones are
 * reported by the gameStore actions that earn them.
 */
export function startAchievementTracking(): void {
  if (started) return
  started = true

  syncAchievements()

  useGameStore.subscribe((state, previous) => {
    if (state.screen === previous.screen || !MANCHE_END_FROM.has(previous.screen)) return
    if ((state.screen !== 'result' && state.screen !== 'final_result') || state.winner === null) return

    reportAchievements(
      getMancheEndAchievements({
        players: state.players,
        winner: state.winner,
        camaleonteCorrectIds: state.camaleonteCorrectIds,
        gameComplete: state.screen === 'final_result',
      }),
      getSpecialRoleGroups(state.players),
    )
  })
}
