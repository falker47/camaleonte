import test from 'node:test'
import assert from 'node:assert/strict'

import { WORD_AGES, WORD_AGE_EXCEPTIONS } from '../.test-build/data/wordAges.js'
import { wordPairs } from '../.test-build/data/wordPairs.js'
import { getAliases } from '../.test-build/data/wordAliases.js'
import { isCamaleonteGuessRight } from '../.test-build/utils/matchWord.js'
import {
  getPairKey,
  getWordAge,
  getWordsForAge,
  getWordsLeftOut,
  normalizeWord,
} from '../.test-build/utils/pickWordPair.js'

const wordsOf = pair => [pair.wordA, pair.wordB, pair.wordC].filter(word => typeof word === 'string')
const findEntry = (...words) => {
  const key = getPairKey({ wordA: words[0], wordB: words[1], wordC: words[2] })
  const entry = wordPairs.find(pair => getPairKey(pair) === key)
  assert.ok(entry, `entry ${words.join(' / ')} not in the list`)
  return entry
}

// Words placed at 14 for their theme (real death, war and violence, dictators,
// man-made disasters, alcohol, drugs, gambling), as approved on 03/12/2026.
// They replace the entries Family mode used to leave out.
const DELICATE_WORDS = [
  'Birra', 'Blackjack', 'Bomba atomica', 'Bunker', 'Carestia', 'Champagne', 'Chernobyl',
  'Cimitero', 'Cocktail', 'Dinamite', 'Drogato', 'Epidemia', 'Fukushima', 'Grappa', 'Guerra',
  'Hannibal Lecter', 'Hiroshima', 'Hitler', 'Limoncello', 'Lotteria', 'Morire', 'Mussolini',
  'Obitorio', 'Pennywise', 'Poker', 'Prosecco', 'Resistenza', 'Rivoluzione', 'Roulette', 'Rum',
  'Sakè', 'Sbornia', 'Slot machine', 'Spritz', 'Stalin', 'Trincea', 'Ubriaco', 'Vino', 'Vodka',
  'Whisky',
]

test('every word of the list has an age', () => {
  const table = new Set(Object.keys(WORD_AGES).map(normalizeWord))
  const missing = []
  for (const pair of wordPairs) {
    const exceptions = new Set(Object.keys(WORD_AGE_EXCEPTIONS[getPairKey(pair)] ?? {}).map(normalizeWord))
    for (const word of wordsOf(pair)) {
      const key = normalizeWord(word)
      if (!table.has(key) && !exceptions.has(key)) missing.push(word)
    }
  }
  assert.deepEqual(missing, [])
})

test('no age is left for a word no longer in the list', () => {
  const listed = new Set(wordPairs.flatMap(pair => wordsOf(pair).map(normalizeWord)))
  assert.deepEqual(Object.keys(WORD_AGES).filter(word => !listed.has(normalizeWord(word))), [])

  const entries = new Map(wordPairs.map(pair => [getPairKey(pair), new Set(wordsOf(pair).map(normalizeWord))]))
  for (const [entryKey, words] of Object.entries(WORD_AGE_EXCEPTIONS)) {
    assert.ok(entries.has(entryKey), `exception for a missing entry: ${entryKey}`)
    for (const word of Object.keys(words)) {
      assert.ok(entries.get(entryKey).has(normalizeWord(word)), `exception for ${word}, not in ${entryKey}`)
    }
  }
})

test('ages are only 6, 10 or 14', () => {
  const ages = [
    ...Object.values(WORD_AGES),
    ...Object.values(WORD_AGE_EXCEPTIONS).flatMap(words => Object.values(words)),
  ]
  assert.deepEqual([...new Set(ages)].sort((a, b) => a - b), [6, 10, 14])
})

test('delicate words are only for 14+', () => {
  for (const word of DELICATE_WORDS) {
    const entries = wordPairs.filter(pair => wordsOf(pair).includes(word))
    assert.ok(entries.length > 0, `${word} not in the list`)
    for (const entry of entries) assert.equal(getWordAge(word, entry), 14, word)
  }
})

test('an exception changes the age only in its entry', () => {
  assert.equal(getWordAge('Scopa', findEntry('Briscola', 'Scopa', 'Rubamazzo')), 10)
  assert.equal(getWordAge('Scopa', findEntry('Scopa', 'Mocio', 'Aspirapolvere')), 6)
})

test('case and spaces do not matter', () => {
  const entry = findEntry('Carnevale', 'Circo', 'Luna park')
  assert.equal(getWordAge('  luna   PARK ', entry), getWordAge('Luna park', entry))
  assert.equal(getWordAge('  luna   PARK ', entry), WORD_AGES['Luna park'])
})

test('a word without an age counts as 14', () => {
  assert.equal(getWordAge('Parola inventata', { wordA: 'Parola inventata', wordB: 'Gatto' }), 14)
})

test('only words within the band are dealt', () => {
  const entry = findEntry('Zanzara', 'Mosca', 'Tafano')
  assert.deepEqual(getWordsForAge(entry, 6), ['Zanzara', 'Mosca'])
  assert.deepEqual(getWordsForAge(entry, 10), ['Zanzara', 'Mosca'])
  assert.deepEqual(getWordsForAge(entry, 14), ['Zanzara', 'Mosca', 'Tafano'])
})

test('the words left out by the band are the ones not dealt', () => {
  const entry = findEntry('Zanzara', 'Mosca', 'Tafano')
  assert.deepEqual(getWordsLeftOut(entry, 6), ['Tafano'])
  assert.deepEqual(getWordsLeftOut(entry, 14), [])
})

test('a guess that is a word left out by the band is still wrong', () => {
  // At 6+ Sospirare (10+) is not dealt, but it is two letters from Respirare:
  // without the left-out words it would pass as a typo.
  const respirare = findEntry('Respirare', 'Sbadigliare', 'Sospirare')
  const dealt = { wordA: 'Respirare', wordB: 'Sbadigliare', leftOutWords: getWordsLeftOut(respirare, 6) }
  const guess = (text, pair) => isCamaleonteGuessRight(text, pair, getAliases(pair.wordA) ?? [])
  assert.equal(guess('Sospirare', dealt), false)
  assert.equal(guess('Respirare', dealt), true)
  assert.equal(guess('respirre', dealt), true)

  // Biliardo (10+) is two letters from Biliardino, an alias of Calciobalilla.
  const calciobalilla = findEntry('Calciobalilla', 'Biliardo', 'Freccette')
  const dealtCalcio = { wordA: 'Calciobalilla', wordB: 'Freccette', leftOutWords: getWordsLeftOut(calciobalilla, 6) }
  assert.equal(guess('Biliardo', dealtCalcio), false)
  assert.equal(guess('Biliardino', dealtCalcio), true)
})

test('the guess still checks the other words dealt, and works for saves without left-out words', () => {
  const dealt = { wordA: 'Respirare', wordB: 'Sbadigliare', wordC: 'Sospirare' }
  assert.equal(isCamaleonteGuessRight('Sospirare', dealt, getAliases('Respirare') ?? []), false)
  assert.equal(isCamaleonteGuessRight('Respirare', dealt, getAliases('Respirare') ?? []), true)
})
