import assert from 'node:assert/strict'
import test from 'node:test'
import { createKnownWords, isWordMatch } from '../.test-build/utils/matchWord.js'
import { getAliasedWords, getAliases, getAllAliases } from '../.test-build/data/wordAliases.js'
import { wordPairs } from '../.test-build/data/wordPairs.js'

// The same dictionary the game uses: every word of the game and every alias.
const knownWords = createKnownWords([
  ...wordPairs.flatMap(pair => [pair.wordA, pair.wordB, pair.wordC].filter(Boolean)),
  ...getAllAliases(),
])

const guess = (text, target, otherWords = []) =>
  isWordMatch(text, target, getAliases(target) ?? [], otherWords, knownWords)

test('accepts typos, articles, elisions and plurals', () => {
  assert.equal(guess('bostn', 'Boston'), true)
  assert.equal(guess('pallavlo', 'Pallavolo'), true)
  assert.equal(guess('il gatto', 'Gatto'), true)
  assert.equal(guess("l'ombrello", 'Ombrello'), true)
  assert.equal(guess('sirenetta', 'La Sirenetta'), true)
  assert.equal(guess('funghi', 'Fungo'), true)
  assert.equal(guess('cuochi', 'Cuoco'), true)
  assert.equal(guess('occhi', 'Occhio'), true)
  assert.equal(guess('scarpa', 'Scarpe'), true)
  assert.equal(guess('ciliegie', 'Ciliegia'), true)
  assert.equal(guess('topi', 'Topo'), true)
  assert.equal(guess('eiffel', 'Torre Eiffel'), true)
})

test('accepts the new aliases', () => {
  assert.equal(guess('frigo', 'Frigorifero'), true)
  assert.equal(guess('volley', 'Pallavolo'), true)
  assert.equal(guess('boxe', 'Pugilato'), true)
  assert.equal(guess('mucca', 'Vacca'), true)
  assert.equal(guess('macchina', 'Auto'), true)
  assert.equal(guess('seoul', 'Seul'), true)
  assert.equal(guess('filadelfia', 'Philadelphia'), true)
  assert.equal(guess('thè', 'Tè'), true)
  assert.equal(guess('dante alighieri', 'Dante'), true)
  assert.equal(guess('pablo picasso', 'Picasso'), true)
  assert.equal(guess('clown', 'Pagliaccio'), true)
  assert.equal(guess('lombrico', 'Verme'), true)
  assert.equal(guess('api', 'Ape'), true)
})

test('rejects common roots, fragments and short words', () => {
  assert.equal(guess('sala', 'Sale'), false)
  assert.equal(guess('man', 'Iron Man'), false)
  assert.equal(guess('cin', 'Cina'), false)
  assert.equal(guess('cane', 'Pane'), false)
  assert.equal(guess('', 'Pane'), false)
})

test('rejects another word of the game that only looks like a typo', () => {
  assert.equal(guess('bocce', 'Bocca'), false)
  assert.equal(guess('polpo', 'Pollo'), false)
  assert.equal(guess('porta', 'Torta'), false)
  assert.equal(guess('trono', 'Treno'), false)
  assert.equal(guess('gatto', 'Topo'), false) // through the alias Ratto
  assert.equal(guess('porto', 'Maiale'), false) // through the alias Porco
  assert.equal(guess('porta', 'Porto'), false)
  assert.equal(guess('batteria', 'Batterio'), false)
  assert.equal(guess('trattore', 'Trattoria'), false)
  assert.equal(guess('camice', 'Camicia'), false)
})

test('still accepts real typos, plurals and the other gender', () => {
  assert.equal(guess('polllo', 'Pollo'), true)
  assert.equal(guess('maestra', 'Maestro'), true)
  assert.equal(guess('infermiera', 'Infermiere'), true)
  assert.equal(guess('zucchino', 'Zucchina'), true)
  assert.equal(guess('lasagna', 'Lasagne'), true)
  assert.equal(guess('camicie', 'Camicia'), true)
  assert.equal(guess('arance', 'Arancia'), true)
  assert.equal(guess('orecchini', 'Orecchino'), true)
  assert.equal(guess('scale', 'Scale', ['Scala mobile', 'Ascensore']), true)
  assert.equal(guess('bocche', 'Bocca'), true)
})

test('rejects a guess that fits a Talpa word of the same pair', () => {
  assert.equal(guess('tennis', 'Ping Pong', ['Tennis', 'Badminton']), false)
  assert.equal(guess('pallamano', 'Pallavolo', ['Pallamano', 'Pallanuoto']), false)
})

test('every alias belongs to a word of the game', () => {
  const words = new Set(wordPairs.flatMap(pair => [pair.wordA, pair.wordB, pair.wordC].filter(Boolean)))
  const missing = getAliasedWords().filter(word => !words.has(word))
  assert.deepEqual(missing, [])
})

test('in every pair the civilians word is accepted and the Talpa words are not', () => {
  for (const pair of wordPairs) {
    const words = [pair.wordA, pair.wordB, pair.wordC].filter(Boolean)
    for (const target of words) {
      const others = words.filter(word => word !== target)
      assert.equal(guess(target, target, others), true, `${target} should match itself`)
      for (const other of others) {
        assert.equal(guess(other, target, others), false, `${other} should not match ${target}`)
      }
    }
  }
})
