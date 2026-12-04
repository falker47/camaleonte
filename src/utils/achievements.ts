import type { Player } from '../store/types'
import { PLAY_GAMES_ACHIEVEMENTS, type AchievementKey } from '../constants/playGamesAchievements.js'

/** The six special roles as Setup offers them (Romeo and Giulietta are one). */
export type SpecialRoleGroup = 'buffone' | 'eterno' | 'duellanti' | 'romeoGiulietta' | 'riccio' | 'oracolo'

const SPECIAL_ROLE_GROUPS: readonly SpecialRoleGroup[] = ['buffone', 'eterno', 'duellanti', 'romeoGiulietta', 'riccio', 'oracolo']

export interface MancheEnd {
  players: Player[]
  winner: 'civilians' | 'last_two'
  camaleonteCorrectIds: string[]
  /** The manche closes the game: the final standings come next. */
  gameComplete: boolean
}

/** Achievements earned when a manche ends; an incremental one counts one step. */
export function getMancheEndAchievements({ players, winner, camaleonteCorrectIds, gameComplete }: MancheEnd): AchievementKey[] {
  const keys: AchievementKey[] = ['siComincia', 'veteranoDellaGiungla']
  const camaleonti = players.filter(p => p.role === 'camaleonte')

  if (winner === 'civilians' && camaleonti.length > 0 && camaleonteCorrectIds.length === 0) keys.push('cacciaGrossa')
  if (winner === 'last_two' && camaleonti.some(p => !p.eliminated)) keys.push('mimetismoPerfetto')
  if (winner === 'last_two' && players.some(p => p.role === 'talpa' && !p.eliminated)) keys.push('aSuaInsaputa')
  if (players.length >= 10) keys.push('tavolata')
  if (gameComplete) keys.push('finoAllUltimaManche')

  return keys
}

export interface Elimination {
  /** Everyone who leaves now: the target and a Romeo or Giulietta who follows. */
  eliminated: Player[]
  turno: number
  /** The player the group voted out; null when the Riccio struck. */
  voted: Player | null
  /** Romeo or Giulietta took the partner along. */
  linked: boolean
}

export function getEliminationAchievements({ eliminated, turno, voted, linked }: Elimination): AchievementKey[] {
  const keys: AchievementKey[] = []

  if (voted?.role === 'talpa') keys.push('talpaSmascherata')
  // Same rule as the bonus in calcFinalScores: out in the first turno, however.
  if (turno === 1 && eliminated.some(p => p.specialRole === 'buffone')) keys.push('rideBeneChiRidePerPrimo')
  if (linked) keys.push('nellaBruttaENellaTragicaSorte')
  if (eliminated.some(p => p.specialRole === 'duellante')) keys.push('chiedoSoddisfazione')

  return keys
}

export function getSpecialRoleGroups(players: Player[]): SpecialRoleGroup[] {
  const groups = new Set<SpecialRoleGroup>()
  for (const { specialRole } of players) {
    if (specialRole === 'duellante') groups.add('duellanti')
    else if (specialRole === 'romeo' || specialRole === 'giulietta') groups.add('romeoGiulietta')
    else if (specialRole) groups.add(specialRole)
  }
  return SPECIAL_ROLE_GROUPS.filter(group => groups.has(group))
}

// --- Progress kept on the phone ---

/**
 * What this phone has earned, whether or not Play Games has it yet: it is sent
 * again at every launch, so nothing is lost offline or before the ids exist.
 */
export interface AchievementProgress {
  unlocked: AchievementKey[]
  /** Incremental achievements: steps done, at most the total. */
  steps: Partial<Record<AchievementKey, number>>
  /** Special roles already played, for Collezionista di ruoli. */
  roles: SpecialRoleGroup[]
}

export function createAchievementProgress(): AchievementProgress {
  return { unlocked: [], steps: {}, roles: [] }
}

function isAchievementKey(value: unknown): value is AchievementKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PLAY_GAMES_ACHIEVEMENTS, value)
}

/** Reads stored progress; anything unreadable counts as nothing earned yet. */
export function parseAchievementProgress(raw: string | null): AchievementProgress {
  const progress = createAchievementProgress()
  if (raw === null) return progress

  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return progress
  }
  if (typeof data !== 'object' || data === null) return progress
  const { unlocked, steps, roles } = data as Record<string, unknown>

  if (Array.isArray(unlocked)) {
    progress.unlocked = [...new Set(unlocked.filter(isAchievementKey))]
      .filter(key => PLAY_GAMES_ACHIEVEMENTS[key].steps === undefined)
  }
  if (typeof steps === 'object' && steps !== null) {
    for (const [key, value] of Object.entries(steps)) {
      const total = isAchievementKey(key) ? PLAY_GAMES_ACHIEVEMENTS[key].steps : undefined
      if (total !== undefined && typeof value === 'number' && Number.isInteger(value) && value > 0) {
        progress.steps[key as AchievementKey] = Math.min(value, total)
      }
    }
  }
  if (Array.isArray(roles)) {
    progress.roles = SPECIAL_ROLE_GROUPS.filter(group => roles.includes(group))
  }

  return progress
}

/**
 * Adds what was just earned. `changed` lists the achievements whose progress
 * moved, the only ones worth sending to Play Games now.
 */
export function recordAchievements(
  current: AchievementProgress,
  keys: AchievementKey[],
  roles: SpecialRoleGroup[] = [],
): { progress: AchievementProgress; changed: AchievementKey[] } {
  const progress: AchievementProgress = {
    unlocked: [...current.unlocked],
    steps: { ...current.steps },
    roles: [...current.roles],
  }
  const changed = new Set<AchievementKey>()

  for (const key of keys) {
    // Counted from the roles below, never one step per call.
    if (key === 'collezionistaDiRuoli') continue
    const total = PLAY_GAMES_ACHIEVEMENTS[key].steps
    if (total === undefined) {
      if (!progress.unlocked.includes(key)) {
        progress.unlocked.push(key)
        changed.add(key)
      }
    } else {
      const done = progress.steps[key] ?? 0
      if (done < total) {
        progress.steps[key] = done + 1
        changed.add(key)
      }
    }
  }

  const newRoles = roles.filter(role => !progress.roles.includes(role))
  if (newRoles.length > 0) {
    progress.roles = SPECIAL_ROLE_GROUPS.filter(group => progress.roles.includes(group) || newRoles.includes(group))
    progress.steps.collezionistaDiRuoli = progress.roles.length
    changed.add('collezionistaDiRuoli')
  }

  return { progress, changed: [...changed] }
}

export type PlayGamesSubmission =
  | { key: AchievementKey; id: string; kind: 'unlock' }
  | { key: AchievementKey; id: string; kind: 'steps'; steps: number }

/** The calls for Play Games, skipping achievements whose id is still empty. */
export function getPlayGamesSubmissions(progress: AchievementProgress, keys: AchievementKey[]): PlayGamesSubmission[] {
  const submissions: PlayGamesSubmission[] = []
  for (const key of keys) {
    const { id, steps: total } = PLAY_GAMES_ACHIEVEMENTS[key]
    if (id.trim() === '') continue
    if (total === undefined) {
      if (progress.unlocked.includes(key)) submissions.push({ key, id, kind: 'unlock' })
    } else {
      const steps = progress.steps[key] ?? 0
      if (steps > 0) submissions.push({ key, id, kind: 'steps', steps })
    }
  }
  return submissions
}
