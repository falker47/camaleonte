import test from 'node:test'
import assert from 'node:assert/strict'

import {
  CUSTOM_CATEGORY,
  MAX_CUSTOM_ENTRIES,
  addCustomEntry,
  getActiveExclusions,
  parseCustomWords,
  serializeCustomWords,
  toCustomWordPairs,
} from '../.test-build/utils/customWords.js'
import { getWordsForAge, isPairAllowed, pickWordPair } from '../.test-build/utils/pickWordPair.js'

const AT_SIX = { needsTriple: false, ageBand: 6, excludedCategories: [] }

test('two words make an entry, tidied and put first', () => {
  const result = addCustomEntry([{ wordA: 'Mare', wordB: 'Lago' }], ['  Zio   Beppe ', 'Zio Franco', '  '])
  assert.deepEqual(result, { entries: [{ wordA: 'Zio Beppe', wordB: 'Zio Franco' }, { wordA: 'Mare', wordB: 'Lago' }] })
})

test('a third word is kept', () => {
  assert.deepEqual(addCustomEntry([], ['Spritz', 'Negroni', 'Bellini']), {
    entries: [{ wordA: 'Spritz', wordB: 'Negroni', wordC: 'Bellini' }],
  })
})

test('one word alone is not an entry', () => {
  assert.deepEqual(addCustomEntry([], ['Mare', '', 'Lago']), { error: 'Scrivi almeno due parole.' })
  assert.deepEqual(addCustomEntry([], ['', ' ', '']), { error: 'Scrivi almeno due parole.' })
})

test('words longer than 30 letters are refused', () => {
  assert.deepEqual(addCustomEntry([], ['a'.repeat(31), 'Lago']), { error: 'Al massimo 30 lettere per parola.' })
  assert.ok('entries' in addCustomEntry([], ['a'.repeat(30), 'Lago']))
})

test('only letters, spaces, apostrophes and hyphens: the guess keyboard has nothing else', () => {
  assert.deepEqual(addCustomEntry([], ['Fiat', 'Fiat 500']), { error: 'Solo lettere: il Camaleonte deve poterla scrivere.' })
  assert.deepEqual(addCustomEntry([], ['Mare!', 'Lago']), { error: 'Solo lettere: il Camaleonte deve poterla scrivere.' })
  assert.ok('entries' in addCustomEntry([], ['Caffè', 'L\'aquila', 'Gratta-e-vinci']))
  assert.ok('entries' in addCustomEntry([], ['Perché', 'Sant’Angelo']))
})

test('the words of an entry must differ, case and spaces aside', () => {
  assert.deepEqual(addCustomEntry([], ['Mare', ' mare ']), { error: 'Le parole devono essere diverse.' })
  assert.deepEqual(addCustomEntry([], ['Mare', 'Lago', 'MARE']), { error: 'Le parole devono essere diverse.' })
})

test('the same entry in any order is already there', () => {
  const entries = [{ wordA: 'Mare', wordB: 'Lago' }]
  assert.deepEqual(addCustomEntry(entries, ['lago', 'MARE']), { error: 'Questa voce c\'è già.' })
  // A third word makes it a different entry.
  assert.ok('entries' in addCustomEntry(entries, ['Mare', 'Lago', 'Fiume']))
})

test('at most 100 entries', () => {
  const full = Array.from({ length: MAX_CUSTOM_ENTRIES }, (_, i) => ({ wordA: `A${'a'.repeat(i)}`, wordB: 'B' }))
  assert.deepEqual(addCustomEntry(full, ['Mare', 'Lago']), { error: 'Al massimo 100 voci: togline qualcuna.' })
})

test('saved and read back', () => {
  const entries = [{ wordA: 'Spritz', wordB: 'Negroni', wordC: 'Bellini' }, { wordA: 'Mare', wordB: 'Lago' }]
  assert.deepEqual(parseCustomWords(serializeCustomWords(entries)), entries)
})

test('missing, broken or foreign data reads as no entries; bad entries are dropped', () => {
  assert.deepEqual(parseCustomWords(null), [])
  assert.deepEqual(parseCustomWords('{not json'), [])
  assert.deepEqual(parseCustomWords(JSON.stringify({ version: 2, entries: [] })), [])
  const raw = JSON.stringify({
    version: 1,
    entries: [{ wordA: 'Mare', wordB: 'Lago' }, { wordA: 'Solo' }, { wordA: 'Fiat', wordB: 'Fiat 500' }, 'x', { wordA: 'Lago', wordB: 'mare' }],
  })
  assert.deepEqual(parseCustomWords(raw), [{ wordA: 'Mare', wordB: 'Lago' }])
})

test('our entries join the deck in their own category, for every age', () => {
  const pairs = toCustomWordPairs([{ wordA: 'Spritz', wordB: 'Negroni' }, { wordA: 'Pandoro', wordB: 'Panettone', wordC: 'Colomba' }])
  assert.equal(pairs[0].category, CUSTOM_CATEGORY)
  assert.equal(CUSTOM_CATEGORY, 'Le nostre parole')
  // Nobody rated them: still dealt to the youngest.
  assert.deepEqual(getWordsForAge(pairs[0], 6), ['Spritz', 'Negroni'])
  assert.equal(isPairAllowed(pairs[0], AT_SIX), true)
  // With two Talpe only entries with a third word.
  assert.equal(isPairAllowed(pairs[0], { ...AT_SIX, needsTriple: true }), false)
  assert.equal(isPairAllowed(pairs[1], { ...AT_SIX, needsTriple: true }), true)
  // Turned off like any category.
  assert.equal(isPairAllowed(pairs[0], { ...AT_SIX, excludedCategories: [CUSTOM_CATEGORY] }), false)
})

test('with our words gone, a choice of only our words turns the others back on', () => {
  const builtIn = ['Natura', 'Cibo']
  const onlyOurs = ['Natura', 'Cibo']
  assert.deepEqual(getActiveExclusions(onlyOurs, builtIn, false), [])
  assert.deepEqual(getActiveExclusions([...onlyOurs, CUSTOM_CATEGORY], builtIn, false), [CUSTOM_CATEGORY])
  // With our words, or with another category still on, the choice stands.
  assert.deepEqual(getActiveExclusions(onlyOurs, builtIn, true), onlyOurs)
  assert.deepEqual(getActiveExclusions(['Natura'], builtIn, false), ['Natura'])
})

test('only our category on: only our entries are dealt, each once before repeating', () => {
  const pairs = toCustomWordPairs([{ wordA: 'Spritz', wordB: 'Negroni' }, { wordA: 'Mare', wordB: 'Lago' }])
  const deck = [{ wordA: 'Cane', wordB: 'Gatto', category: 'Natura' }, ...pairs]
  const filter = { ...AT_SIX, excludedCategories: ['Natura'] }
  const first = pickWordPair(deck, [], filter, () => 0)
  const second = pickWordPair(deck, first.seenKeys, filter, () => 0)
  assert.equal(first.pair.category, CUSTOM_CATEGORY)
  assert.equal(second.pair.category, CUSTOM_CATEGORY)
  assert.notEqual(first.pair.wordA, second.pair.wordA)
})
