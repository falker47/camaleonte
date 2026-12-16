import test from 'node:test'
import assert from 'node:assert/strict'

import {
  checkWinCondition,
  clampRoleCounts,
  getMaxImpostors,
  getSurvivalThreshold,
} from '../.test-build/utils/winCondition.js'

let nextId = 0

function player(role, eliminated = false) {
  nextId += 1
  return {
    id: `p${nextId}`,
    name: `${role}-${nextId}`,
    role,
    word: null,
    eliminated,
    eliminatedInTurno: eliminated ? 1 : null,
  }
}

test('survival threshold scales with initial player count', () => {
  assert.equal(getSurvivalThreshold(3), 2)
  assert.equal(getSurvivalThreshold(5), 2)
  assert.equal(getSurvivalThreshold(6), 3)
  assert.equal(getSurvivalThreshold(8), 3)
  assert.equal(getSurvivalThreshold(9), 4)
  assert.equal(getSurvivalThreshold(12), 4)
})

test('civilians win when all impostors are eliminated', () => {
  const players = [
    player('civile'),
    player('civile'),
    player('camaleonte', true),
    player('civile', true),
    player('civile', true),
    player('civile', true),
  ]

  assert.equal(checkWinCondition(players, 6), 'civilians')
})

test('a surviving impostor wins at the dynamic threshold', () => {
  const players = [
    player('camaleonte'),
    player('civile'),
    player('civile'),
    player('civile', true),
    player('civile', true),
    player('civile', true),
  ]

  assert.equal(checkWinCondition(players, 6), 'last_two')
})

test('the game continues above the dynamic threshold', () => {
  const players = [
    player('talpa'),
    player('civile'),
    player('civile'),
    player('civile'),
    player('civile'),
    player('civile', true),
    player('civile', true),
    player('civile', true),
    player('civile', true),
  ]

  assert.equal(checkWinCondition(players, 9), null)
})

// Voting out one impostor per turno, the Civili can win with the most the lobby
// allows, and could not with one more (6 players, 2 Camaleonti and 2 Talpe).
test('the Civili can always catch the most impostors the lobby allows', () => {
  const voteOutImpostors = (total, impostors) => {
    const players = Array.from({ length: total }, (_, i) => player(i < impostors ? 'talpa' : 'civile'))
    for (const p of players.slice(0, impostors)) {
      p.eliminated = true
      const result = checkWinCondition(players, total)
      if (result) return result
    }
    return null
  }
  for (let total = 3; total <= 12; total++) {
    const max = getMaxImpostors(total)
    assert.equal(voteOutImpostors(total, max), 'civilians', `${total} players, ${max} impostors`)
    assert.equal(voteOutImpostors(total, max + 1), 'last_two', `${total} players, ${max + 1} impostors`)
  }
  assert.equal(getMaxImpostors(6), 3)
  // A lobby or an old save with 2 Camaleonti and 2 Talpe for 6 players loses a Camaleonte.
  assert.deepEqual(clampRoleCounts(6, 2, 2), [1, 2])
  assert.deepEqual(clampRoleCounts(7, 2, 2), [2, 2])
})
