import test from 'node:test'
import assert from 'node:assert/strict'

import {
  getPlayerGridLayout,
  getPlayerGridMinHeight,
  PLAYER_GRID_GAP,
} from '../.test-build/utils/playerGridLayout.js'

const used = ({ rows, cell }) => rows * cell + (rows - 1) * PLAYER_GRID_GAP

test('the fields never need more than the space they get, from 3 to 12 players', () => {
  for (const height of [110, 150, 190, 230, 274, 320, 360]) {
    for (let count = 3; count <= 12; count += 1) {
      const space = Math.max(height, getPlayerGridMinHeight(count))
      const layout = getPlayerGridLayout(count, space)
      assert.ok(used(layout) <= space, `${count} players in ${space}px`)
      assert.ok(layout.cols * layout.rows >= count)
    }
  }
})

test('adding players never makes the names bigger', () => {
  for (const height of [110, 150, 190, 230, 274, 320, 360]) {
    let previous = Infinity
    for (let count = 3; count <= 12; count += 1) {
      const { font } = getPlayerGridLayout(count, Math.max(height, getPlayerGridMinHeight(count)))
      assert.ok(font <= previous, `${count} players in ${height}px: ${font} > ${previous}`)
      previous = font
    }
  }
})

test('names stay about a quarter of the field height, and the leftover is small', () => {
  for (let height = 80; height <= 330; height += 2) {
    for (let count = 3; count <= 12; count += 1) {
      const layout = getPlayerGridLayout(count, Math.max(height, getPlayerGridMinHeight(count)))
      assert.ok(layout.font / layout.cell >= 0.22, `${count} players in ${height}px: ${layout.font}px in ${layout.cell}px`)
      assert.ok(layout.spare <= 80, `${count} players in ${height}px: ${layout.spare}px left`)
      assert.equal(used(layout) + layout.spare, Math.max(height, getPlayerGridMinHeight(count)))
    }
  }
})

test('few players on a tall phone get one wide column; twelve share three', () => {
  assert.equal(getPlayerGridLayout(3, 274).cols, 1)
  assert.equal(getPlayerGridLayout(12, 274).cols, 3)
  assert.ok(getPlayerGridLayout(3, 274).font > getPlayerGridLayout(12, 274).font)
})
