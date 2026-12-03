import test from 'node:test'
import assert from 'node:assert/strict'

import {
  addVote,
  createGameSnapshot,
  createInitialGuessSession,
  createInitialVoteSession,
  getSavedGameSummary,
  parseGameSnapshot,
  serializeGameSnapshot,
  undoLastVote,
} from '../.test-build/store/gameSnapshot.js'
import { getAgeBand } from '../.test-build/utils/pickWordPair.js'

function player(id, name, role, word) {
  return {
    id,
    name,
    role,
    word,
    eliminated: false,
    eliminatedInTurno: null,
  }
}

function persistedState(overrides = {}) {
  const players = [
    player('p1', 'Anna', 'civile', 'mare'),
    player('p2', 'Luca', 'talpa', 'lago'),
    player('p3', 'Marta', 'camaleonte', null),
  ]

  return {
    screen: 'vote',
    playerNames: players.map(p => p.name),
    config: {
      camaleonteCount: 1,
      talpaCount: 1,
      duration: 2,
      specialRoles: { oracolo: true },
    },
    players,
    wordPair: { wordA: 'mare', wordB: 'lago', category: 'Natura' },
    dealIndex: 2,
    manche: 2,
    turno: 2,
    eliminatedThisTurnoId: null,
    linkedEliminatedThisTurnoId: null,
    camaleonteGuessResult: null,
    camaleonteCorrectIds: [],
    winner: null,
    scores: { Anna: 2, Luca: 0, Marta: 1 },
    roundScores: {},
    riccioStrikeActive: false,
    postRiccioStrike: false,
    oracoloRevealActive: false,
    oracoloRevealedIds: [],
    voteSession: {
      ...createInitialVoteSession(),
      votes: { p1: 1, p3: 1 },
      voteHistory: ['p1', 'p3'],
      tieBreakIds: ['p1', 'p3'],
    },
    guessSession: createInitialGuessSession(),
    oracoloPendingRevealId: null,
    ...overrides,
  }
}

test('versioned snapshot round-trips the active game state', () => {
  const snapshot = createGameSnapshot(persistedState(), 123456)
  const parsed = parseGameSnapshot(serializeGameSnapshot(snapshot))

  assert.deepEqual(parsed, snapshot)
  assert.deepEqual(getSavedGameSummary(parsed), {
    savedAt: 123456,
    playerCount: 3,
    manche: 2,
    totalManche: 6,
    turno: 2,
    screen: 'vote',
  })
})

test('saved-game summary exposes both session manche and in-game turn', () => {
  const snapshot = createGameSnapshot(persistedState({
    screen: 'deal',
    manche: 4,
    turno: 1,
  }), 15)

  assert.deepEqual(getSavedGameSummary(snapshot), {
    savedAt: 15,
    playerCount: 3,
    manche: 4,
    totalManche: 6,
    turno: 1,
    screen: 'deal',
  })
})

test('Camaleonte private input is locked again when restored', () => {
  const state = persistedState({
    screen: 'camaleonte_guess',
    eliminatedThisTurnoId: 'p3',
    guessSession: {
      phase: 'input',
      draft: 'ma',
      timeLeft: 37,
      privacyLocked: false,
    },
  })

  const parsed = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(state, 10)))

  assert.equal(parsed.state.guessSession.phase, 'input')
  assert.equal(parsed.state.guessSession.draft, 'ma')
  assert.equal(parsed.state.guessSession.timeLeft, 37)
  assert.equal(parsed.state.guessSession.privacyLocked, true)
})

test('committed vote draw and pending Oracolo target survive serialization', () => {
  const state = persistedState({
    screen: 'oracolo_reveal',
    voteSession: {
      votes: {},
      voteHistory: [],
      tieBreakIds: ['p1', 'p3'],
      pendingDrawIds: ['p1', 'p3'],
      randomPickId: 'p3',
    },
    oracoloRevealActive: true,
    oracoloPendingRevealId: 'p2',
  })

  const parsed = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(state, 20)))

  assert.equal(parsed.state.voteSession.randomPickId, 'p3')
  assert.deepEqual(parsed.state.voteSession.pendingDrawIds, ['p1', 'p3'])
  assert.equal(parsed.state.oracoloPendingRevealId, 'p2')
})

test('corrupt, unsupported or dangling snapshots are rejected', () => {
  assert.equal(parseGameSnapshot('{not json'), null)

  const unsupported = createGameSnapshot(persistedState(), 30)
  unsupported.version = 2
  assert.equal(parseGameSnapshot(JSON.stringify(unsupported)), null)

  const dangling = createGameSnapshot(persistedState({
    eliminatedThisTurnoId: 'missing-player',
  }), 40)
  assert.equal(parseGameSnapshot(JSON.stringify(dangling)), null)
})


test('legacy snapshots without duration restore as unlimited and migrate manche once', () => {
  const legacy = createGameSnapshot(persistedState({
    manche: 3,
    usedPairIndices: [4, 9, 12],
  }), 60)

  delete legacy.state.config.duration
  delete legacy.state.manche

  const parsed = parseGameSnapshot(JSON.stringify(legacy))

  assert.ok(parsed)
  assert.equal(parsed.state.config.duration, 'unlimited')
  assert.equal(parsed.state.manche, 3)
  assert.equal('usedPairIndices' in parsed.state, false)
  assert.deepEqual(getSavedGameSummary(parsed), {
    savedAt: 60,
    playerCount: 3,
    manche: 3,
    totalManche: null,
    turno: 2,
    screen: 'vote',
  })
})

test('finite duration and explicit manche progress survive snapshot restore parsing', () => {
  const parsed = parseGameSnapshot(JSON.stringify(createGameSnapshot(persistedState({
    manche: 5,
    config: {
      camaleonteCount: 1,
      talpaCount: 1,
      duration: 3,
      specialRoles: { oracolo: true },
    },
  }), 70)))

  assert.ok(parsed)
  assert.equal(parsed.state.config.duration, 3)
  assert.equal(parsed.state.manche, 5)
  assert.equal(getSavedGameSummary(parsed).totalManche, 9)
})


test('pre-polish finite result snapshots migrate to the dedicated final screen', () => {
  const parsed = parseGameSnapshot(JSON.stringify(createGameSnapshot(persistedState({
    screen: 'result',
    manche: 6,
    config: {
      camaleonteCount: 1,
      talpaCount: 1,
      duration: 2,
      specialRoles: { oracolo: true },
    },
  }), 80)))

  assert.ok(parsed)
  assert.equal(parsed.state.screen, 'final_result')
})

test('dedicated final result snapshots remain resumable', () => {
  const parsed = parseGameSnapshot(JSON.stringify(createGameSnapshot(persistedState({
    screen: 'final_result',
    manche: 6,
  }), 90)))

  assert.ok(parsed)
  assert.equal(parsed.state.screen, 'final_result')
})

test('a snapshot cannot resume setup or home', () => {
  for (const screen of ['home', 'setup']) {
    const snapshot = createGameSnapshot(persistedState({ screen }), 50)
    assert.equal(parseGameSnapshot(JSON.stringify(snapshot)), null)
  }
})

test('legacy Spettro saves restore as Eterno with voting history and elimination intact', () => {
  const state = persistedState()
  state.config.specialRoles = { oracolo: true, spettro: true }
  state.players[0].specialRole = 'spettro'
  state.players[0].eliminated = true
  state.players[0].eliminatedInTurno = 1

  const parsed = parseGameSnapshot(JSON.stringify(createGameSnapshot(state, 110)))

  assert.ok(parsed)
  assert.equal(parsed.state.config.specialRoles.eterno, true)
  assert.equal(Object.hasOwn(parsed.state.config.specialRoles, 'spettro'), false)
  assert.equal(parsed.state.players[0].specialRole, 'eterno')
  assert.equal(parsed.state.players[0].eliminated, true)
  assert.equal(parsed.state.players[0].eliminatedInTurno, 1)
  assert.deepEqual(parsed.state.voteSession, state.voteSession)
  assert.equal(serializeGameSnapshot(parsed).includes('"spettro"'), false)
})

test('current Eterno settings win over a conflicting legacy key', () => {
  const state = persistedState()
  state.config.specialRoles = { spettro: true, eterno: false }
  state.players[1].specialRole = 'eterno'

  const parsed = parseGameSnapshot(JSON.stringify(createGameSnapshot(state, 120)))

  assert.ok(parsed)
  assert.deepEqual(parsed.state.config.specialRoles, { eterno: false })
  assert.equal(parsed.state.players[1].specialRole, 'eterno')
  assert.equal(serializeGameSnapshot(parsed).includes('"spettro"'), false)
})

test('the excluded categories survive a snapshot; older saves without them still restore', () => {
  const state = persistedState()
  state.config.excludedCategories = ['Concetti', 'Intrattenimento']
  const parsed = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(state, 130)))
  assert.deepEqual(parsed?.state.config.excludedCategories, ['Concetti', 'Intrattenimento'])

  const legacy = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(persistedState(), 131)))
  assert.ok(legacy)
  assert.equal(legacy.state.config.excludedCategories, undefined)

  for (const broken of ['Concetti', ['Concetti', 3], { Concetti: true }]) {
    const invalid = persistedState()
    invalid.config.excludedCategories = broken
    assert.equal(parseGameSnapshot(JSON.stringify(createGameSnapshot(invalid, 132))), null)
  }
})

test('the age band survives a snapshot; an invalid one is rejected', () => {
  const state = persistedState()
  state.config.ageBand = 10
  const parsed = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(state, 140)))
  assert.equal(parsed?.state.config.ageBand, 10)

  for (const broken of [8, '10', true]) {
    const invalid = persistedState()
    invalid.config.ageBand = broken
    assert.equal(parseGameSnapshot(JSON.stringify(createGameSnapshot(invalid, 141))), null, String(broken))
  }
})

test('a game saved with Family mode on still restores', () => {
  const state = persistedState()
  state.config.familyMode = true
  const parsed = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(state, 142)))
  assert.ok(parsed)
  assert.equal(parsed.state.config.familyMode, true)
  assert.equal(parsed.state.config.ageBand, undefined)
  assert.equal(getAgeBand(parsed.state.config), 10)
})

test('the words left out by the age band survive a snapshot; an invalid list is rejected', () => {
  const state = persistedState()
  state.wordPair = { wordA: 'Respirare', wordB: 'Sbadigliare', leftOutWords: ['Sospirare'] }
  const parsed = parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(state, 142)))
  assert.ok(parsed)
  assert.deepEqual(parsed.state.wordPair.leftOutWords, ['Sospirare'])

  for (const bad of ['Sospirare', [3], null]) {
    const broken = persistedState()
    broken.wordPair = { wordA: 'Respirare', wordB: 'Sbadigliare', leftOutWords: bad }
    assert.equal(parseGameSnapshot(serializeGameSnapshot(createGameSnapshot(broken, 142))), null)
  }
})

test('addVote counts the vote and remembers its order', () => {
  const start = createInitialVoteSession()

  const once = addVote(start, 'p1')
  const twice = addVote(once, 'p1')
  const third = addVote(twice, 'p2')

  assert.deepEqual(third.votes, { p1: 2, p2: 1 })
  assert.deepEqual(third.voteHistory, ['p1', 'p1', 'p2'])
  assert.deepEqual(start, createInitialVoteSession())
})

test('undoLastVote removes only the last vote and keeps the tie-break', () => {
  const session = {
    ...createInitialVoteSession(),
    tieBreakIds: ['p1', 'p2'],
    votes: { p1: 2, p2: 1 },
    voteHistory: ['p1', 'p2', 'p1'],
  }

  const undone = undoLastVote(session)
  assert.deepEqual(undone.votes, { p1: 1, p2: 1 })
  assert.deepEqual(undone.voteHistory, ['p1', 'p2'])
  assert.deepEqual(undone.tieBreakIds, ['p1', 'p2'])

  const twice = undoLastVote(undone)
  assert.deepEqual(twice.votes, { p1: 1 })
  assert.equal(Object.hasOwn(twice.votes, 'p2'), false)
  assert.deepEqual(session.voteHistory, ['p1', 'p2', 'p1'])
})

test('undoLastVote with no votes leaves the session unchanged', () => {
  const session = createInitialVoteSession()
  assert.equal(undoLastVote(session), session)
})
