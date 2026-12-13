/**
 * How the lobby lays out the player names in the space it keeps for them.
 * The space stays the same from 3 to 12 players, so the rest of the lobby never
 * moves. The fields stay compact, a little taller than the name: one wide column
 * only when the whole list fits at full size, else they share the row (2, then 3
 * columns) and the names get smaller. The lobby keeps room for a full group
 * (PLAYER_GRID_FULL_HEIGHT): with fewer names the rest stays around them.
 */

import { MAX_PLAYERS, MIN_PLAYERS } from '../constants/gameConfig.js'

export const PLAYER_GRID_GAP = 8

interface Mode { cols: number; minCell: number; maxCell: number; maxFont: number }

// maxFont: the size a typical name still fits in that width. maxCell keeps the
// name about 40% of the field height: no tall, empty box around it.
const MODES: Mode[] = [
  { cols: 1, minCell: 56, maxCell: 56, maxFont: 22 },
  { cols: 2, minCell: 40, maxCell: 52, maxFont: 20 },
  { cols: 3, minCell: 34, maxCell: 44, maxFont: 16 },
]
const COMPACT = MODES[MODES.length - 1]
const MIN_FONT = 14
const FONT_PER_CELL = 0.4

export interface PlayerGridLayout {
  cols: number
  rows: number
  /** Field height in px. */
  cell: number
  /** Name size in px. */
  font: number
}

function gridHeight(rows: number, cell: number) {
  return rows * cell + (rows - 1) * PLAYER_GRID_GAP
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
  return { ...layout, font: Math.round(font) }
}

/** `count` fields in three columns, the most compact way to show them. */
function compactHeight(count: number, cell: number) {
  return gridHeight(Math.max(1, Math.ceil(count / COMPACT.cols)), cell)
}

/** The least height the fields need: three columns at the smallest size. */
export function getPlayerGridMinHeight(count: number): number {
  return compactHeight(count, COMPACT.minCell)
}

/** What a full group needs at full size, in three columns: the lobby keeps this for
 *  the names and gives the rest to the gaps between its other sections. */
export const PLAYER_GRID_FULL_HEIGHT = compactHeight(MAX_PLAYERS, COMPACT.maxCell)
