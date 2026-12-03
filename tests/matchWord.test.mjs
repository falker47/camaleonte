import assert from 'node:assert/strict'
import test from 'node:test'
import { isWordMatch } from '../.test-build/utils/matchWord.js'
import { getAliasedWords, getAliases } from '../.test-build/data/wordAliases.js'
import { wordPairs } from '../.test-build/data/wordPairs.js'

const guess = (text, target, otherWords = []) =>
  isWordMatch(text, target, getAliases(target) ?? [], otherWords)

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
})

test('rejects common roots, fragments and short words', () => {
  assert.equal(guess('sala', 'Sale'), false)
  assert.equal(guess('man', 'Iron Man'), false)
  assert.equal(guess('cin', 'Cina'), false)
  assert.equal(guess('cane', 'Pane'), false)
  assert.equal(guess('', 'Pane'), false)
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
