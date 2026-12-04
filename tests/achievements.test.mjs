import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createAchievementProgress,
  getEliminationAchievements,
  getMancheEndAchievements,
  getPlayGamesSubmissions,
  getSpecialRoleGroups,
  parseAchievementProgress,
  recordAchievements,
} from '../.test-build/utils/achievements.js'
import { PLAY_GAMES_ACHIEVEMENTS } from '../.test-build/constants/playGamesAchievements.js'

let nextId = 0

function player(role, { eliminated = false, specialRole } = {}) {
  nextId += 1
  return {
    id: `p${nextId}`,
    name: `${role}-${nextId}`,
    role,
    word: null,
    eliminated,
    eliminatedInTurno: eliminated ? 1 : null,
    ...(specialRole && { specialRole }),
  }
}

function civili(count, options) {
  return Array.from({ length: count }, () => player('civile', options))
}

test('every manche counts towards the first and the 50-manche achievements', () => {
  const keys = getMancheEndAchievements({
    players: [player('talpa', { eliminated: true }), ...civili(3)],
    winner: 'civilians',
    camaleonteCorrectIds: [],
    gameComplete: false,
  })
  assert.deepEqual(keys, ['siComincia', 'veteranoDellaGiungla'])
})

test('Caccia grossa needs a Camaleonte in play and no right guess', () => {
  const camaleonte = player('camaleonte', { eliminated: true })
  const end = { players: [camaleonte, ...civili(4)], winner: 'civilians', gameComplete: false }

  assert.ok(getMancheEndAchievements({ ...end, camaleonteCorrectIds: [] }).includes('cacciaGrossa'))
  assert.ok(!getMancheEndAchievements({ ...end, camaleonteCorrectIds: [camaleonte.id] }).includes('cacciaGrossa'))
  assert.ok(!getMancheEndAchievements({
    players: [player('talpa', { eliminated: true }), ...civili(4)],
    winner: 'civilians',
    camaleonteCorrectIds: [],
    gameComplete: false,
  }).includes('cacciaGrossa'))
})

test('impostor wins credit the survivor: Camaleonte or Talpa', () => {
  const camaleonteWin = getMancheEndAchievements({
    players: [player('camaleonte'), player('talpa', { eliminated: true }), ...civili(1), ...civili(2, { eliminated: true })],
    winner: 'last_two',
    camaleonteCorrectIds: [],
    gameComplete: false,
  })
  assert.ok(camaleonteWin.includes('mimetismoPerfetto'))
  assert.ok(!camaleonteWin.includes('aSuaInsaputa'))

  const talpaWin = getMancheEndAchievements({
    players: [player('talpa'), ...civili(1), ...civili(2, { eliminated: true })],
    winner: 'last_two',
    camaleonteCorrectIds: [],
    gameComplete: false,
  })
  assert.ok(talpaWin.includes('aSuaInsaputa'))
  assert.ok(!talpaWin.includes('mimetismoPerfetto'))
})

test('Tavolata from 10 players, Fino all\'ultima manche on the final standings', () => {
  const nine = getMancheEndAchievements({ players: civili(9), winner: 'civilians', camaleonteCorrectIds: [], gameComplete: false })
  const ten = getMancheEndAchievements({ players: civili(10), winner: 'civilians', camaleonteCorrectIds: [], gameComplete: true })
  assert.ok(!nine.includes('tavolata'))
  assert.ok(!nine.includes('finoAllUltimaManche'))
  assert.ok(ten.includes('tavolata'))
  assert.ok(ten.includes('finoAllUltimaManche'))
})

test('eliminations: Talpa voted out, Buffone in turno 1, lovers, duellanti', () => {
  const talpa = player('talpa')
  assert.deepEqual(getEliminationAchievements({ eliminated: [talpa], turno: 2, voted: talpa, linked: false }), ['talpaSmascherata'])
  // Struck by the Riccio, not voted out: no Talpa smascherata.
  assert.deepEqual(getEliminationAchievements({ eliminated: [talpa], turno: 2, voted: null, linked: false }), [])

  const buffone = player('civile', { specialRole: 'buffone' })
  assert.deepEqual(getEliminationAchievements({ eliminated: [buffone], turno: 1, voted: buffone, linked: false }), ['rideBeneChiRidePerPrimo'])
  assert.deepEqual(getEliminationAchievements({ eliminated: [buffone], turno: 2, voted: buffone, linked: false }), [])

  const romeo = player('civile', { specialRole: 'romeo' })
  const giulietta = player('civile', { specialRole: 'giulietta' })
  assert.deepEqual(
    getEliminationAchievements({ eliminated: [romeo, giulietta], turno: 3, voted: romeo, linked: true }),
    ['nellaBruttaENellaTragicaSorte'],
  )

  const duellante = player('civile', { specialRole: 'duellante' })
  assert.deepEqual(getEliminationAchievements({ eliminated: [duellante], turno: 3, voted: null, linked: false }), ['chiedoSoddisfazione'])
})

test('special roles group Romeo with Giulietta and keep Setup order', () => {
  const players = [
    player('civile', { specialRole: 'oracolo' }),
    player('civile', { specialRole: 'giulietta' }),
    player('civile', { specialRole: 'romeo' }),
    player('civile', { specialRole: 'duellante' }),
    player('civile', { specialRole: 'duellante' }),
    player('talpa'),
  ]
  assert.deepEqual(getSpecialRoleGroups(players), ['duellanti', 'romeoGiulietta', 'oracolo'])
})

test('recording: unlocks once, counts up to the total, collects distinct roles', () => {
  let { progress, changed } = recordAchievements(createAchievementProgress(), ['siComincia', 'veteranoDellaGiungla'], ['riccio'])
  assert.deepEqual(progress.unlocked, ['siComincia'])
  assert.equal(progress.steps.veteranoDellaGiungla, 1)
  assert.deepEqual(progress.roles, ['riccio'])
  assert.equal(progress.steps.collezionistaDiRuoli, 1)
  assert.deepEqual([...changed].sort(), ['collezionistaDiRuoli', 'siComincia', 'veteranoDellaGiungla'])

  ;({ progress, changed } = recordAchievements(progress, ['siComincia'], ['riccio']))
  assert.deepEqual(changed, [])

  ;({ progress, changed } = recordAchievements(progress, [], ['buffone', 'riccio']))
  assert.deepEqual(progress.roles, ['buffone', 'riccio'])
  assert.equal(progress.steps.collezionistaDiRuoli, 2)
  assert.deepEqual(changed, ['collezionistaDiRuoli'])

  const total = PLAY_GAMES_ACHIEVEMENTS.ancoraUna.steps
  for (let i = 0; i < total + 3; i += 1) ({ progress } = recordAchievements(progress, ['ancoraUna']))
  assert.equal(progress.steps.ancoraUna, total)
  assert.deepEqual(recordAchievements(progress, ['ancoraUna']).changed, [])
})

test('stored progress: bad data counts as nothing, unknown keys are dropped', () => {
  assert.deepEqual(parseAchievementProgress(null), createAchievementProgress())
  assert.deepEqual(parseAchievementProgress('not json'), createAchievementProgress())
  assert.deepEqual(parseAchievementProgress('42'), createAchievementProgress())

  const parsed = parseAchievementProgress(JSON.stringify({
    unlocked: ['siComincia', 'siComincia', 'nonEsiste', 'ancoraUna'],
    steps: { ancoraUna: 99, veteranoDellaGiungla: 3, siComincia: 1, collezionistaDiRuoli: -1 },
    roles: ['oracolo', 'buffone', 'mago'],
  }))
  assert.deepEqual(parsed.unlocked, ['siComincia'])
  assert.deepEqual(parsed.steps, { ancoraUna: PLAY_GAMES_ACHIEVEMENTS.ancoraUna.steps, veteranoDellaGiungla: 3 })
  assert.deepEqual(parsed.roles, ['buffone', 'oracolo'])

  const { progress } = recordAchievements(createAchievementProgress(), ['colpoDiCoda', 'veteranoDellaGiungla'], ['eterno'])
  assert.deepEqual(parseAchievementProgress(JSON.stringify(progress)), progress)
})

test('submissions skip achievements whose Play Console id is still empty', () => {
  const { progress } = recordAchievements(createAchievementProgress(), ['siComincia', 'veteranoDellaGiungla'])
  const keys = ['siComincia', 'veteranoDellaGiungla', 'colpoDiCoda']
  const saved = {
    siComincia: PLAY_GAMES_ACHIEVEMENTS.siComincia.id,
    veteranoDellaGiungla: PLAY_GAMES_ACHIEVEMENTS.veteranoDellaGiungla.id,
  }

  try {
    PLAY_GAMES_ACHIEVEMENTS.siComincia.id = ''
    PLAY_GAMES_ACHIEVEMENTS.veteranoDellaGiungla.id = ''
    assert.deepEqual(getPlayGamesSubmissions(progress, keys), [])

    PLAY_GAMES_ACHIEVEMENTS.siComincia.id = 'CgkIunlock'
    PLAY_GAMES_ACHIEVEMENTS.veteranoDellaGiungla.id = 'CgkIsteps'
    assert.deepEqual(getPlayGamesSubmissions(progress, keys), [
      { key: 'siComincia', id: 'CgkIunlock', kind: 'unlock' },
      { key: 'veteranoDellaGiungla', id: 'CgkIsteps', kind: 'steps', steps: 1 },
    ])
  } finally {
    PLAY_GAMES_ACHIEVEMENTS.siComincia.id = saved.siComincia
    PLAY_GAMES_ACHIEVEMENTS.veteranoDellaGiungla.id = saved.veteranoDellaGiungla
  }
})

test('achievement list: 16 entries, incremental totals as in Play Console', () => {
  const entries = Object.entries(PLAY_GAMES_ACHIEVEMENTS)
  assert.equal(entries.length, 16)
  for (const [key, achievement] of entries) {
    assert.ok(achievement.name.length > 0, key)
    assert.equal(typeof achievement.id, 'string', key)
  }
  assert.equal(PLAY_GAMES_ACHIEVEMENTS.collezionistaDiRuoli.steps, 6)
  assert.equal(PLAY_GAMES_ACHIEVEMENTS.ancoraUna.steps, 10)
  assert.equal(PLAY_GAMES_ACHIEVEMENTS.veteranoDellaGiungla.steps, 50)
})
