import type { AgeBand, Player } from '../store/types'

export const MAX_PLAYERS = 12
export const MIN_PLAYERS = 3
export const MAX_PLAYER_NAME_LENGTH = 20
export const MAX_CAMALEONTE = 2
export const MAX_TALPE = 2
export const MAX_PARTICLES = 20

// --- Age of the youngest player: which words can be dealt ---

// Each age with who it is for, as the lobby shows it: «10+ ragazzi».
export const AGE_BAND_OPTIONS: { value: AgeBand; label: string; group: string }[] = [
  { value: 6, label: '6+', group: 'bambini' },
  { value: 10, label: '10+', group: 'ragazzi' },
  { value: 14, label: '14+', group: 'grandi' },
]

// --- Suggested roles: [camaleonti, talpe] per player count ---

// With 3-4 players: 1 Camaleonte and no Talpa, helped by the category hint.
export const SUGGESTED_ROLES: Record<number, [number, number]> = {
  3: [1, 0], 4: [1, 0],
  5: [1, 0], 6: [1, 1],
  7: [1, 1], 8: [1, 2],
  9: [1, 2], 10: [1, 2],
  11: [2, 2], 12: [2, 2],
}

/** Aiuto al Camaleonte (`categoryHint`) suggested for small groups: up to 4 players. */
export function getSuggestedCategoryHint(playerCount: number): boolean {
  return playerCount <= 4
}

// --- Scoring ---

// Civili who find two or more impostors score more: with one impostor they win
// most manche, with more they win about half. A right guess takes one point off.
export const CIVILE_WIN_POINTS = 2
export const CIVILE_WIN_POINTS_MANY_IMPOSTORS = 3
export const CIVILE_POISON_MALUS = 1
// The same at every group size. The Camaleonte has no word, so surviving is the
// hardest win of all, and always worth more than guessing once caught.
export const CAMALEONTE_SURVIVAL_POINTS = 5
export const CAMALEONTE_GUESS_POINTS = 3
export const TALPA_WIN_POINTS = 4
export const BUFFONE_BONUS_POINTS = 2
export const DUELLANTE_TRANSFER_POINTS = 1
export const MAX_TALPA_PARTIAL_POINTS = 2

/** Points of each Civile when the Civili win; `poisoned`: a Camaleonte guessed the word. */
export function getCivileWinPoints(players: Player[], poisoned = false): number {
  const impostors = players.filter(p => p.role === 'camaleonte' || p.role === 'talpa').length
  const points = impostors >= 2 ? CIVILE_WIN_POINTS_MANY_IMPOSTORS : CIVILE_WIN_POINTS
  return poisoned ? points - CIVILE_POISON_MALUS : points
}

/** An eliminated Talpa scores the Civili eliminated in earlier turni, at most 2. */
function getTalpaPartialPoints(players: Player[], talpaTurno: number): number {
  const eliminatedCivili = players.filter(
    p => p.role === 'civile' && p.eliminated && p.eliminatedInTurno !== null && p.eliminatedInTurno < talpaTurno
  ).length
  return Math.min(MAX_TALPA_PARTIAL_POINTS, eliminatedCivili)
}

/**
 * The scores before the manche just played: its points taken back out. The
 * same manche can be scored twice (two Camaleonti guessing one after the
 * other) or cancelled after it was scored, and must never count twice.
 */
export function scoresBeforeManche(scores: Record<string, number>, roundScores: Record<string, number>): Record<string, number> {
  const before = { ...scores }
  for (const [name, points] of Object.entries(roundScores)) {
    if (name in before) before[name] -= points
  }
  return before
}

/** Points of the manche that just ended, added to `prevScores`. */
export function calcFinalScores(
  players: Player[],
  winner: 'civilians' | 'last_two',
  camaleonteCorrectIds: Set<string>,
  prevScores: Record<string, number>
): { scores: Record<string, number>; roundScores: Record<string, number> } {
  const roundScores: Record<string, number> = {}
  const scores = { ...prevScores }
  const civileWinPoints = getCivileWinPoints(players, camaleonteCorrectIds.size > 0)

  for (const p of players) {
    let pts = 0

    if (winner === 'civilians') {
      if (p.role === 'civile') pts = civileWinPoints
      if (p.role === 'camaleonte' && camaleonteCorrectIds.has(p.id)) pts = CAMALEONTE_GUESS_POINTS
      if (p.role === 'talpa' && p.eliminated) pts = getTalpaPartialPoints(players, p.eliminatedInTurno ?? 0)
    }

    if (winner === 'last_two') {
      if (p.role === 'camaleonte' && !p.eliminated) pts = CAMALEONTE_SURVIVAL_POINTS
      if (p.role === 'talpa' && !p.eliminated) pts = TALPA_WIN_POINTS
      if (p.role === 'camaleonte' && p.eliminated && camaleonteCorrectIds.has(p.id)) pts = CAMALEONTE_GUESS_POINTS
      if (p.role === 'talpa' && p.eliminated) pts = getTalpaPartialPoints(players, p.eliminatedInTurno ?? 0)
    }

    if (p.specialRole === 'buffone' && p.eliminatedInTurno === 1) pts += BUFFONE_BONUS_POINTS

    roundScores[p.name] = pts
    scores[p.name] = (scores[p.name] ?? 0) + pts
  }

  // Duellanti: the first one out gives a point to the other; out together, nobody does.
  const duellanti = players.filter(p => p.specialRole === 'duellante')
  if (duellanti.length === 2) {
    const [a, b] = duellanti
    let loser: Player | null = null
    if (a.eliminated && !b.eliminated) loser = a
    else if (b.eliminated && !a.eliminated) loser = b
    else if (a.eliminated && b.eliminated && a.eliminatedInTurno != null && b.eliminatedInTurno != null && a.eliminatedInTurno !== b.eliminatedInTurno) {
      loser = a.eliminatedInTurno < b.eliminatedInTurno ? a : b
    }

    if (loser) {
      const gainer = loser === a ? b : a
      roundScores[loser.name] -= DUELLANTE_TRANSFER_POINTS
      scores[loser.name] -= DUELLANTE_TRANSFER_POINTS
      roundScores[gainer.name] += DUELLANTE_TRANSFER_POINTS
      scores[gainer.name] += DUELLANTE_TRANSFER_POINTS
    }
  }

  return { scores, roundScores }
}
