import type { GameConfig, Player } from '../store/types'

export type RoundOutcomeKind = 'civili' | 'camaleonte' | 'talpa' | 'impostori'
export type RoundWinner = 'civilians' | 'last_two'

/** Who won the manche, as told by the result banner. */
export function getRoundOutcomeKind(
  players: Player[],
  winner: RoundWinner | null,
  correctIds: string[],
  config: Pick<GameConfig, 'camaleonteCount' | 'talpaCount'>,
): RoundOutcomeKind | null {
  const hasCamaleonte = config.camaleonteCount > 0
  const hasTalpa = config.talpaCount > 0
  const poisoned = correctIds.length > 0
  const active = players.filter(p => !p.eliminated)
  const camaleonteSurvived = active.some(p => p.role === 'camaleonte')
  const talpaSurvived = active.some(p => p.role === 'talpa')

  if (winner === 'civilians') {
    if (!poisoned) return 'civili'
    return hasCamaleonte ? 'camaleonte' : null
  }
  if (winner !== 'last_two') return null
  if (camaleonteSurvived && !talpaSurvived) return hasCamaleonte ? 'camaleonte' : null
  if (talpaSurvived && !camaleonteSurvived) {
    if (!poisoned) return hasTalpa ? 'talpa' : null
    return hasCamaleonte && hasTalpa ? 'impostori' : null
  }
  if (camaleonteSurvived && talpaSurvived) return hasCamaleonte && hasTalpa ? 'impostori' : null
  return null
}

/** A Camaleonte wins if still in game or if the guess was right; a Talpa only if still in game. */
export function isRoundWinner(player: Player, kind: RoundOutcomeKind | null, correctIds: string[]): boolean {
  if (player.role === 'civile') return kind === 'civili'
  if (player.role === 'camaleonte') {
    return (kind === 'camaleonte' || kind === 'impostori') && (!player.eliminated || correctIds.includes(player.id))
  }
  return (kind === 'talpa' || kind === 'impostori') && !player.eliminated
}

/**
 * Rows of the unmasking card. A lone Camaleonte and a lone Talpa share a row;
 * otherwise impostors of the same role go two by two, Camaleonti first,
 * and one left alone gets a full row. A pair with a name too long for a
 * half-width tile is split into two full rows.
 */
export function arrangeImpostors<T extends Pick<Player, 'role' | 'name'>>(players: T[]): T[][] {
  const camaleonti = players.filter(p => p.role === 'camaleonte')
  const talpe = players.filter(p => p.role === 'talpa')
  const pairs: T[][] = []
  if (camaleonti.length === 1 && talpe.length === 1) pairs.push([camaleonti[0], talpe[0]])
  else {
    for (const group of [camaleonti, talpe]) {
      for (let i = 0; i < group.length; i += 2) pairs.push(group.slice(i, i + 2))
    }
  }
  return pairs.flatMap(row => (row.every(p => fitsTile(p.name)) ? [row] : row.map(p => [p])))
}

/** The stamp over the caught impostors, agreeing in gender and number. */
export function caughtStamp(camaleonti: number, talpe: number): 'Preso!' | 'Presa!' | 'Presi!' | 'Prese!' {
  if (camaleonti + talpe > 1) return camaleonti === 0 ? 'Prese!' : 'Presi!'
  return camaleonti === 1 ? 'Preso!' : 'Presa!'
}

// Glyph widths in em for a black-weight sans (measured on Arial/Roboto, rounded up).
const EXTRA_WIDE = /[mwMW]/
const NARROW = /[iljIìíïÌÍ'.,]/
const UPPER = /[A-ZÀ-ÖØ-Þ]/
const SAFETY = 1.06

function textWidthEm(word: string): number {
  return [...word].reduce((sum, c) =>
    sum + (EXTRA_WIDE.test(c) ? 1 : NARROW.test(c) ? 0.34 : UPPER.test(c) ? 0.78 : 0.6), 0)
}

function widestWordEm(text: string): number {
  return Math.max(0.6, ...text.split(/\s+/).map(textWidthEm)) * SAFETY
}

// A half-width tile is 111px wide on a 320px screen: at the 12px floor it holds about 9.2em.
const TILE_MAX_EM = 9.2

/** True when every word of the name fits a half-width tile without breaking. */
export function fitsTile(name: string): boolean {
  return widestWordEm(name) <= TILE_MAX_EM
}

/**
 * CSS font size that keeps the widest word of `text` on one line inside the
 * nearest size container (`@container`), between `minPx` and `maxPx`.
 * With `wholeLine` the whole text is kept on one line, not just its widest word.
 * Below `minPx` the text is allowed to wrap instead of becoming unreadable.
 * `leadEm` reserves room for something before the text on the same line (an icon), in em.
 */
export function fitFontSize(text: string, maxPx: number, minPx = 12, wholeLine = false, leadEm = 0): string {
  const em = (wholeLine ? Math.max(0.6, textWidthEm(text)) * SAFETY : widestWordEm(text)) + leadEm
  return `clamp(${minPx}px, calc(100cqi / ${em.toFixed(2)}), ${maxPx}px)`
}

// Glyph widths in em for regular/semibold UI text (measured on Segoe UI, Arial, Roboto).
const MID = /[frt ]/
const LINE_SAFETY = 1.05

function lineWidthEm(text: string): number {
  return [...text].reduce((sum, c) =>
    sum + (EXTRA_WIDE.test(c) ? 0.84 : NARROW.test(c) ? 0.25 : MID.test(c) ? 0.33 : UPPER.test(c) ? 0.66 : 0.53), 0) * LINE_SAFETY
}

/**
 * CSS font size that keeps the whole `text` (regular or semibold) on one line
 * inside the nearest `@container`, between `minPx` and `maxPx`. Below `minPx`
 * the line may wrap.
 */
export function fitLineFontSize(text: string, maxPx: number, minPx: number): string {
  return `clamp(${minPx}px, calc(100cqi / ${lineWidthEm(text).toFixed(2)}), ${maxPx}px)`
}
