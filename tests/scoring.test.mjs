import test from 'node:test'
import assert from 'node:assert/strict'

import { calcFinalScores, scoresBeforeManche } from '../.test-build/constants/gameConfig.js'

/** A player named after their role and number; `out` is the turno they left in. */
function player(name, role, { out = null, specialRole } = {}) {
  return {
    id: name,
    name,
    role,
    word: null,
    eliminated: out !== null,
    eliminatedInTurno: out,
    ...(specialRole && { specialRole }),
  }
}

const civili = (count, startAt = 1) =>
  Array.from({ length: count }, (_, i) => player(`C${startAt + i}`, 'civile'))

test('civili win: 2 pt each, a Talpa out scores the Civili out before her', () => {
  const players = [
    player('C1', 'civile', { out: 1 }),
    ...civili(3, 2),
    player('T', 'talpa', { out: 3 }),
  ]
  const { scores, roundScores } = calcFinalScores(players, 'civilians', new Set(), {})
  assert.deepEqual(roundScores, { C1: 2, C2: 2, C3: 2, C4: 2, T: 1 })
  assert.deepEqual(scores, roundScores)
})

test('a Talpa scores at most 2, and not for Civili out in her own turno', () => {
  const players = [
    player('C1', 'civile', { out: 1 }),
    player('C2', 'civile', { out: 2 }),
    player('C3', 'civile', { out: 3 }),
    player('C4', 'civile', { out: 4 }),
    ...civili(3, 5),
    player('T', 'talpa', { out: 4 }),
  ]
  assert.equal(calcFinalScores(players, 'civilians', new Set(), {}).roundScores.T, 2)

  const sameTurno = [player('C1', 'civile', { out: 2 }), ...civili(3, 2), player('T', 'talpa', { out: 2 })]
  assert.equal(calcFinalScores(sameTurno, 'civilians', new Set(), {}).roundScores.T, 0)
})

test('civili win: 3 pt each against two or more impostors, 2 after a right guess', () => {
  const vsTwo = [player('M', 'camaleonte', { out: 1 }), player('T', 'talpa', { out: 2 }), ...civili(4)]
  assert.equal(calcFinalScores(vsTwo, 'civilians', new Set(), {}).roundScores.C1, 3)
  assert.equal(calcFinalScores(vsTwo, 'civilians', new Set(['M']), {}).roundScores.C1, 2)
})

test('a right guess leaves the Civili 1 pt and gives the Camaleonte 3', () => {
  const players = [player('M', 'camaleonte', { out: 1 }), ...civili(3)]
  const { roundScores } = calcFinalScores(players, 'civilians', new Set(['M']), {})
  assert.deepEqual(roundScores, { M: 3, C1: 1, C2: 1, C3: 1 })
})

// The bug this table fixes: with 3-4 players a caught Camaleonte who guessed scored more than one never caught.
test('surviving beats guessing at every group size, even with the duel won', () => {
  for (let n = 3; n <= 12; n++) {
    const survived = [player('M', 'camaleonte'), ...civili(n - 1)]
    // Duellanti from 4 players: the other one out first, then the Camaleonte, who guesses.
    const duellante = n >= 4 ? 'duellante' : undefined
    const caught = [
      player('M', 'camaleonte', { out: duellante ? 2 : 1, specialRole: duellante }),
      player('C1', 'civile', { out: duellante ? 1 : null, specialRole: duellante }),
      ...civili(n - 2, 2),
    ]
    const survival = calcFinalScores(survived, 'last_two', new Set(), {}).roundScores.M
    const guessAndDuel = calcFinalScores(caught, 'civilians', new Set(['M']), {}).roundScores.M
    assert.ok(survival > guessAndDuel, `${n} giocatori: sopravvive ${survival}, indovina col duello ${guessAndDuel}`)
  }
})

test('impostors at the threshold: survivors score, Civili get nothing', () => {
  const players = [
    player('M', 'camaleonte'),
    player('T', 'talpa'),
    player('C1', 'civile'),
    player('C2', 'civile', { out: 1 }),
    player('C3', 'civile', { out: 2 }),
    player('C4', 'civile', { out: 3 }),
  ]
  const { roundScores } = calcFinalScores(players, 'last_two', new Set(), {})
  assert.deepEqual(roundScores, { M: 5, T: 4, C1: 0, C2: 0, C3: 0, C4: 0 })

  const four = [player('M', 'camaleonte'), player('C1', 'civile'), player('C2', 'civile', { out: 1 }), player('C3', 'civile', { out: 2 })]
  assert.equal(calcFinalScores(four, 'last_two', new Set(), {}).roundScores.M, 5)
})

test('a wrong guess scores nothing', () => {
  const players = [player('M', 'camaleonte', { out: 1 }), ...civili(4)]
  const { roundScores } = calcFinalScores(players, 'civilians', new Set(), {})
  assert.equal(roundScores.M, 0)
  assert.equal(roundScores.C1, 2)
})

test('the Buffone out in turno 1 gets 2 bonus points on top', () => {
  const players = [
    player('B', 'civile', { out: 1, specialRole: 'buffone' }),
    ...civili(3),
    player('T', 'talpa', { out: 2 }),
  ]
  const { roundScores } = calcFinalScores(players, 'civilians', new Set(), {})
  assert.equal(roundScores.B, 4)

  const later = players.map(p => (p.id === 'B' ? { ...p, eliminatedInTurno: 2 } : p))
  assert.equal(calcFinalScores(later, 'civilians', new Set(), {}).roundScores.B, 2)
})

test('Duellanti: the first one out gives 1 pt to the other, none if out together', () => {
  const base = [...civili(3), player('T', 'talpa', { out: 3 })]
  const duel = (outA, outB) => [
    player('D1', 'civile', { out: outA, specialRole: 'duellante' }),
    player('D2', 'civile', { out: outB, specialRole: 'duellante' }),
    ...base,
  ]

  const firstOut = calcFinalScores(duel(1, 2), 'civilians', new Set(), {}).roundScores
  assert.equal(firstOut.D1, 1)
  assert.equal(firstOut.D2, 3)

  const onlyOne = calcFinalScores(duel(null, 2), 'civilians', new Set(), {}).roundScores
  assert.equal(onlyOne.D1, 3)
  assert.equal(onlyOne.D2, 1)

  const together = calcFinalScores(duel(2, 2), 'civilians', new Set(), {}).roundScores
  assert.equal(together.D1, 2)
  assert.equal(together.D2, 2)
})

test('scores add up to the earlier manche', () => {
  const players = [player('M', 'camaleonte', { out: 1 }), ...civili(3)]
  const { scores } = calcFinalScores(players, 'civilians', new Set(), { M: 5, C1: 1 })
  assert.deepEqual(scores, { M: 5, C1: 3, C2: 2, C3: 2 })
})

test('scoresBeforeManche takes the manche points back out', () => {
  assert.deepEqual(scoresBeforeManche({ A: 7, B: 2, C: 0 }, { A: 3, B: 2 }), { A: 4, B: 0, C: 0 })
  assert.deepEqual(scoresBeforeManche({ A: 7 }, {}), { A: 7 })
})

// Two Camaleonti tied as Romeo and Giulietta both leave and both guess: the manche
// is scored after each guess, and the second scoring must replace the first.
test('scoring the same manche again does not count it twice', () => {
  const before = { M1: 0, M2: 0, C1: 6, C2: 6, C3: 6 }
  const players = [
    player('M1', 'camaleonte', { out: 2, specialRole: 'romeo' }),
    player('M2', 'camaleonte', { out: 2, specialRole: 'giulietta' }),
    ...civili(3),
  ]

  const first = calcFinalScores(players, 'civilians', new Set(), before)
  const second = calcFinalScores(players, 'civilians', new Set(['M2']), scoresBeforeManche(first.scores, first.roundScores))

  assert.deepEqual(second.roundScores, { M1: 0, M2: 3, C1: 2, C2: 2, C3: 2 })
  assert.deepEqual(second.scores, { M1: 0, M2: 3, C1: 8, C2: 8, C3: 8 })
})
