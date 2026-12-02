import test from 'node:test'
import assert from 'node:assert/strict'

import {
  arrangeImpostors,
  caughtStamp,
  fitFontSize,
  fitsTile,
  getRoundOutcomeKind,
  isRoundWinner,
} from '../.test-build/utils/roundReveal.js'

let nextId = 0

function player(role, { eliminated = false, name } = {}) {
  nextId += 1
  return {
    id: `p${nextId}`,
    name: name ?? `${role}-${nextId}`,
    role,
    word: null,
    eliminated,
    eliminatedInTurno: eliminated ? 1 : null,
  }
}

const roles = rows => rows.map(row => row.map(p => p.role))

test('a lone Camaleonte and a lone Talpa share one row', () => {
  const players = [player('civile'), player('talpa'), player('camaleonte')]
  assert.deepEqual(roles(arrangeImpostors(players)), [['camaleonte', 'talpa']])
})

test('a single impostor gets a row of its own', () => {
  assert.deepEqual(roles(arrangeImpostors([player('civile'), player('camaleonte')])), [['camaleonte']])
  assert.deepEqual(roles(arrangeImpostors([player('talpa'), player('civile')])), [['talpa']])
})

test('impostors of the same role are paired, the odd one stays alone', () => {
  assert.deepEqual(roles(arrangeImpostors([player('talpa'), player('camaleonte'), player('talpa')])), [['camaleonte'], ['talpa', 'talpa']])
  assert.deepEqual(roles(arrangeImpostors([player('talpa'), player('camaleonte'), player('camaleonte')])), [['camaleonte', 'camaleonte'], ['talpa']])
  assert.deepEqual(roles(arrangeImpostors([player('talpa'), player('camaleonte'), player('talpa'), player('camaleonte')])), [['camaleonte', 'camaleonte'], ['talpa', 'talpa']])
  assert.deepEqual(roles(arrangeImpostors([player('camaleonte'), player('camaleonte')])), [['camaleonte', 'camaleonte']])
  assert.deepEqual(roles(arrangeImpostors([player('talpa'), player('talpa')])), [['talpa', 'talpa']])
})

test('more than two impostors of one role still fit two per row', () => {
  const players = [player('talpa'), player('talpa'), player('talpa')]
  assert.deepEqual(roles(arrangeImpostors(players)), [['talpa', 'talpa'], ['talpa']])
})

test('arrangement keeps the deal order inside each role', () => {
  const a = player('talpa', { name: 'Anna' })
  const b = player('talpa', { name: 'Bruno' })
  assert.deepEqual(arrangeImpostors([a, player('civile'), b])[0].map(p => p.name), ['Anna', 'Bruno'])
})

test('no impostors gives no rows', () => {
  assert.deepEqual(arrangeImpostors([player('civile'), player('civile')]), [])
})

test('the stamp agrees with how many impostors were caught', () => {
  assert.equal(caughtStamp(1, 0), 'Preso!')
  assert.equal(caughtStamp(0, 1), 'Presa!')
  assert.equal(caughtStamp(0, 2), 'Prese!')
  assert.equal(caughtStamp(1, 1), 'Presi!')
  assert.equal(caughtStamp(2, 0), 'Presi!')
  assert.equal(caughtStamp(2, 2), 'Presi!')
})

const config = { camaleonteCount: 1, talpaCount: 1 }

test('outcome: civilians win when every impostor is out and nobody guessed', () => {
  const players = [player('civile'), player('camaleonte', { eliminated: true }), player('talpa', { eliminated: true })]
  assert.equal(getRoundOutcomeKind(players, 'civilians', [], config), 'civili')
})

test('outcome: a right guess hands the win to the Camaleonte', () => {
  const cam = player('camaleonte', { eliminated: true })
  const players = [player('civile'), cam, player('talpa', { eliminated: true })]
  assert.equal(getRoundOutcomeKind(players, 'civilians', [cam.id], config), 'camaleonte')
})

test('outcome: who survives to the end decides the impostor win', () => {
  const cam = player('camaleonte')
  const talpa = player('talpa')
  const camOut = player('camaleonte', { eliminated: true })
  const talpaOut = player('talpa', { eliminated: true })
  assert.equal(getRoundOutcomeKind([player('civile'), cam, talpaOut], 'last_two', [], config), 'camaleonte')
  assert.equal(getRoundOutcomeKind([player('civile'), camOut, talpa], 'last_two', [], config), 'talpa')
  assert.equal(getRoundOutcomeKind([player('civile'), cam, talpa], 'last_two', [], config), 'impostori')
  assert.equal(getRoundOutcomeKind([player('civile'), camOut, talpa], 'last_two', [camOut.id], config), 'impostori')
})

test('outcome: a Talpa-only game can still be won by the Talpa', () => {
  const players = [player('civile'), player('civile', { eliminated: true }), player('talpa')]
  assert.equal(getRoundOutcomeKind(players, 'last_two', [], { camaleonteCount: 0, talpaCount: 1 }), 'talpa')
})

test('outcome: no winner yet means no outcome', () => {
  assert.equal(getRoundOutcomeKind([player('civile'), player('talpa')], null, [], config), null)
})

test('winners: only impostors still in game, or the one who guessed, win', () => {
  const guessed = player('camaleonte', { eliminated: true })
  const out = player('camaleonte', { eliminated: true })
  const alive = player('camaleonte')
  assert.equal(isRoundWinner(guessed, 'camaleonte', [guessed.id]), true)
  assert.equal(isRoundWinner(out, 'camaleonte', [guessed.id]), false)
  assert.equal(isRoundWinner(alive, 'impostori', []), true)
  assert.equal(isRoundWinner(player('talpa'), 'impostori', []), true)
  assert.equal(isRoundWinner(player('talpa', { eliminated: true }), 'impostori', []), false)
  assert.equal(isRoundWinner(player('talpa'), 'camaleonte', []), false)
})

test('winners: civilians win together, eliminated or not', () => {
  assert.equal(isRoundWinner(player('civile', { eliminated: true }), 'civili', []), true)
  assert.equal(isRoundWinner(player('civile'), 'camaleonte', []), false)
  assert.equal(isRoundWinner(player('camaleonte', { eliminated: true }), 'civili', []), false)
  assert.equal(isRoundWinner(player('civile'), null, []), false)
})

test('fit: the widest word sets the size, between the minimum and the maximum', () => {
  assert.equal(fitFontSize('Mercante', 20), 'clamp(12px, calc(100cqi / 5.51), 20px)')
  assert.equal(fitFontSize('Mercante', 20, 13), 'clamp(13px, calc(100cqi / 5.51), 20px)')
  assert.equal(fitFontSize('Il libro della giungla', 20), fitFontSize('giungla', 20))
  assert.equal(fitFontSize('', 20), 'clamp(12px, calc(100cqi / 0.64), 20px)')
})

const widthOf = text => Number(fitFontSize(text, 20).match(/\/ ([\d.]+)/)[1])

test('fit: capitals and m/w count wider, i/l narrower', () => {
  assert.ok(widthOf('mmmm') > widthOf('AAAA'))
  assert.ok(widthOf('AAAA') > widthOf('aaaa'))
  assert.ok(widthOf('aaaa') > widthOf('iiii'))
  assert.equal(widthOf('AAAA'), 3.31)
})

test('fit: measured black-weight widths stay inside the estimate', () => {
  // Arial/Roboto 900, em per word: never wider than the estimate, so the word fits.
  assert.ok(widthOf('GIANFRANCESCOMARINO') >= 0.751 * 19)
  assert.ok(widthOf('Contrabbandiere') >= 0.611 * 15)
  assert.ok(widthOf('Climatizzatore') >= 0.562 * 14)
  assert.ok(widthOf('Massimiliano') >= 0.597 * 12)
  assert.ok(widthOf('Wolfgang') >= 0.629 * 8)
})

test('arrangement: a name too long for a tile splits its pair into full rows', () => {
  const long = player('talpa', { name: 'GIANFRANCESCOMARINO' })
  const cam = player('camaleonte', { name: 'Massimiliano Ferrari' })
  assert.deepEqual(arrangeImpostors([cam, long]).map(row => row.map(p => p.name)), [['Massimiliano Ferrari'], ['GIANFRANCESCOMARINO']])
  const pair = [player('talpa', { name: 'Gianfrancesco' }), player('talpa', { name: 'Sebastiano' })]
  assert.equal(arrangeImpostors(pair).length, 1)
})

test('fit: tiles take long ordinary names, not long single words', () => {
  for (const name of ['Massimiliano Ferrari', 'Gianfrancesco', 'Bartolomeo', 'Annamaria Bernasconi', 'Pierluigi']) {
    assert.ok(fitsTile(name), name)
  }
  for (const name of ['GIANFRANCESCOMARINO', 'GIANFRANCESCO', 'Mariagraziaantonella', 'WWWWWWWWWW']) {
    assert.ok(!fitsTile(name), name)
  }
})
