import test from 'node:test'
import assert from 'node:assert/strict'

import { parseSeenPairs, serializeSeenPairs } from '../.test-build/store/gameSnapshot.js'
import { getPairKey, isPairAllowed, pickWordPair } from '../.test-build/utils/pickWordPair.js'
import { wordPairs } from '../.test-build/data/wordPairs.js'

const ALL = { needsTriple: false, familyMode: false }

// mulberry32: a small deterministic random source for repeatable runs.
function seeded(seed = 7) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const deck = [
  { wordA: 'Mare', wordB: 'Lago', wordC: 'Fiume' },
  { wordA: 'Gatto', wordB: 'Cane' },
  { wordA: 'Birra', wordB: 'Vino', wordC: 'Grappa', notForFamily: true },
  { wordA: 'Pizza', wordB: 'Focaccia', wordC: 'Piadina' },
]

test('seen pairs survive a serialize/parse round trip, in order', () => {
  const keys = ['lago|mare', 'cane|gatto', 'focaccia|piadina|pizza']
  assert.deepEqual(parseSeenPairs(serializeSeenPairs(keys)), keys)
})

test('seen pairs parsing drops duplicates and empty keys', () => {
  const raw = JSON.stringify({ version: 1, keys: ['a|b', '', 'c|d', 'a|b'] })
  assert.deepEqual(parseSeenPairs(raw), ['a|b', 'c|d'])
})

test('missing, corrupted or foreign seen pairs mean an empty memory', () => {
  assert.deepEqual(parseSeenPairs(null), [])
  assert.deepEqual(parseSeenPairs('{not json'), [])
  assert.deepEqual(parseSeenPairs(JSON.stringify({ version: 2, keys: ['a|b'] })), [])
  assert.deepEqual(parseSeenPairs(JSON.stringify({ version: 1, keys: 'a|b' })), [])
  assert.deepEqual(parseSeenPairs(JSON.stringify({ version: 1, keys: ['a|b', 3] })), [])
  assert.deepEqual(parseSeenPairs(JSON.stringify([4, 9, 12])), [])
})

test('the pair key depends on the words, not on their order, case or spacing', () => {
  const key = getPairKey({ wordA: 'Pesce palla', wordB: 'Medusa', wordC: 'Murena' })
  assert.equal(key, getPairKey({ wordA: ' murena', wordB: 'pesce  palla', wordC: 'MEDUSA ' }))
  assert.notEqual(key, getPairKey({ wordA: 'Pesce palla', wordB: 'Medusa' }))
  assert.notEqual(getPairKey({ wordA: 'Ghiacciaio', wordB: 'Vulcano' }), getPairKey({ wordA: 'Ghiacciaia', wordB: 'Vulcano' }))
})

test('every entry of the word list has its own key', () => {
  const keys = wordPairs.map(getPairKey)
  const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index)
  assert.deepEqual(duplicates, [])
})

test('pairs are not dealt again until all the allowed ones have been dealt', () => {
  let seenKeys = []
  const dealt = []
  for (let i = 0; i < deck.length; i++) {
    const pick = pickWordPair(deck, seenKeys, ALL, () => 0)
    dealt.push(getPairKey(pick.pair))
    seenKeys = pick.seenKeys
  }
  assert.equal(new Set(dealt).size, deck.length)
  assert.deepEqual(seenKeys, dealt)
})

test('when the deck runs out the memory restarts, without the pair played last', () => {
  const seenKeys = deck.map(getPairKey)
  const lastKey = seenKeys[seenKeys.length - 1]
  for (const value of [0, 0.3, 0.6, 0.99]) {
    const pick = pickWordPair(deck, seenKeys, ALL, () => value)
    assert.notEqual(getPairKey(pick.pair), lastKey)
    assert.deepEqual(pick.seenKeys, [getPairKey(pick.pair)])
  }
})

test('a pair cancelled with invalidate stays seen and is not dealt again', () => {
  const first = pickWordPair(deck, [], ALL, () => 0)
  const second = pickWordPair(deck, first.seenKeys, ALL, () => 0)
  assert.notEqual(getPairKey(second.pair), getPairKey(first.pair))
  assert.deepEqual(second.seenKeys.slice(0, 1), first.seenKeys)
})

test('restarting forgets only the pairs of the current deck', () => {
  const triples = deck.filter(pair => pair.wordC != null).map(getPairKey)
  const pairOnly = getPairKey(deck[1])
  const pick = pickWordPair(deck, [pairOnly, ...triples], { needsTriple: true, familyMode: false }, () => 0)
  assert.equal(pick.seenKeys[0], pairOnly)
  assert.equal(pick.seenKeys.length, 2)
})

test('keys of entries removed in a newer version are forgotten', () => {
  const pick = pickWordPair(deck, ['vecchia|voce', getPairKey(deck[0])], ALL, () => 0)
  assert.deepEqual(pick.seenKeys, [getPairKey(deck[0]), getPairKey(pick.pair)])
})

test('Family mode and the third word filter combine', () => {
  assert.equal(isPairAllowed(deck[0], { needsTriple: true, familyMode: true }), true)
  assert.equal(isPairAllowed(deck[1], { needsTriple: true, familyMode: true }), false)
  assert.equal(isPairAllowed(deck[2], { needsTriple: true, familyMode: true }), false)
  assert.equal(isPairAllowed(deck[2], { needsTriple: true, familyMode: false }), true)
  assert.equal(isPairAllowed(deck[1], { needsTriple: false, familyMode: true }), true)
})

test('with the real list, a full Family deck with several Talpe never breaks the filters', () => {
  const filter = { needsTriple: true, familyMode: true }
  const poolSize = wordPairs.filter(pair => isPairAllowed(pair, filter)).length
  assert.ok(poolSize > 400)

  const random = seeded()
  let seenKeys = []
  const dealt = new Set()
  for (let i = 0; i < poolSize; i++) {
    const pick = pickWordPair(wordPairs, seenKeys, filter, random)
    assert.ok(pick.pair.wordC != null)
    assert.notEqual(pick.pair.notForFamily, true)
    dealt.add(getPairKey(pick.pair))
    seenKeys = pick.seenKeys
  }
  assert.equal(dealt.size, poolSize)

  const restart = pickWordPair(wordPairs, seenKeys, filter, random)
  assert.equal(restart.seenKeys.length, 1)
  assert.notEqual(restart.seenKeys[0], seenKeys[seenKeys.length - 1])
})

test('Family mode leaves out exactly the entries approved for exclusion', () => {
  const excluded = wordPairs.filter(pair => pair.notForFamily === true).map(pair => pair.wordA).sort()
  assert.deepEqual(excluded, [
    'Birra', 'Bomba atomica', 'Cimitero', 'Guerra', 'Guerra', 'Hiroshima', 'Hitler',
    'Joker', 'Pazzo', 'Poker', 'Prosecco', 'Roulette', 'Russare', 'Sakè', 'Sbornia',
    'Sorbetto', 'Videogioco', 'Whisky',
  ])
})
