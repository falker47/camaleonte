/**
 * How the lobby lays out the player names in the space it keeps for them.
 * The space stays the same from 3 to 12 players, so the rest of the lobby never
 * moves: few players get wide, tall fields with big names; past a threshold the
 * fields share the row (2, then 3 columns) and the names get smaller.
 */

export const PLAYER_GRID_GAP = 8

interface Mode { cols: number; minCell: number; maxCell: number; maxFont: number }

// maxFont: the size a typical name still fits in that width. maxCell keeps the
// name about a quarter of the field height: no tall box around small text.
const MODES: Mode[] = [
  { cols: 1, minCell: 52, maxCell: 88, maxFont: 24 },
  { cols: 2, minCell: 46, maxCell: 80, maxFont: 20 },
  { cols: 3, minCell: 34, maxCell: 64, maxFont: 16 },
]
const MIN_FONT = 14
const FONT_PER_CELL = 0.34
const MIN_PLAYERS = 3

export interface PlayerGridLayout {
  cols: number
  rows: number
  /** Field height in px. */
  cell: number
  /** Name size in px. */
  font: number
  /** Height left over once the fields have reached their largest size, in px. */
  spare: number
}

function fitMode(count: number, height: number) {
  for (const [index, mode] of MODES.entries()) {
    const rows = Math.max(1, Math.ceil(count / mode.cols))
    const fit = (height - (rows - 1) * PLAYER_GRID_GAP) / rows
    if (fit < mode.minCell && index < MODES.length - 1) continue
    const cell = Math.floor(Math.min(mode.maxCell, Math.max(mode.minCell, fit)))
    const font = Math.min(mode.maxFont, Math.max(MIN_FONT, cell * FONT_PER_CELL))
    return { cols: mode.cols, rows, cell, font }
  }
  throw new Error('unreachable')
}

/** `count` is the cells (names plus the «+ Aggiungi» tile); `height` the space for them, in px. */
export function getPlayerGridLayout(count: number, height: number): PlayerGridLayout {
  const layout = fitMode(count, height)
  // Adding a player never makes the names bigger, even where the columns change.
  let font = layout.font
  for (let fewer = MIN_PLAYERS; fewer < count; fewer += 1) {
    font = Math.min(font, fitMode(fewer, height).font)
  }
  const used = layout.rows * layout.cell + (layout.rows - 1) * PLAYER_GRID_GAP
  return { ...layout, font: Math.round(font), spare: Math.max(0, Math.floor(height - used)) }
}

/** The least height the fields need: three columns at the smallest size. */
export function getPlayerGridMinHeight(count: number): number {
  const last = MODES[MODES.length - 1]
  const rows = Math.max(1, Math.ceil(count / last.cols))
  return rows * last.minCell + (rows - 1) * PLAYER_GRID_GAP
}
