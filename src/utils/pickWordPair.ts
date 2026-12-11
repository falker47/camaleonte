import type { AgeBand, GameConfig, WordPair, WordPairEntry } from '../store/types'
// With the extension: the test build runs this file in Node, which needs it.
import { WORD_AGES, WORD_AGE_EXCEPTIONS } from '../data/wordAges.js'

export interface PairFilter {
  /** More than one Talpa: only entries with a third word can be dealt. */
  needsTriple: boolean
  /** Age of the youngest player: only words that suit it count, and are dealt. */
  ageBand: AgeBand
  /** Categories turned off in Setup. Entries without a category are always allowed. */
  excludedCategories: readonly string[]
}

export interface PairPick {
  pair: WordPairEntry
  /** The memory to keep after this deal, oldest first: the chosen key is last. */
  seenKeys: string[]
}

/**
 * Stable identity of an entry across app versions: its words, not its position
 * in the list. Order, case and spacing do not matter; a reworded entry counts
 * as a new one.
 */
export function getPairKey(pair: Pick<WordPairEntry, 'wordA' | 'wordB' | 'wordC'>): string {
  return [pair.wordA, pair.wordB, pair.wordC]
    .filter((word): word is string => typeof word === 'string')
    .map(normalizeWord)
    .filter(word => word.length > 0)
    .sort()
    .join('|')
}

/** A word as compared across the app: case and spacing do not matter. */
export function normalizeWord(word: string): string {
  return word.trim().replace(/\s+/g, ' ').toLocaleLowerCase('it')
}

const ageByWord = new Map(Object.entries(WORD_AGES).map(([word, age]) => [normalizeWord(word), age]))
const agesByEntry = new Map(Object.entries(WORD_AGE_EXCEPTIONS).map(([entryKey, words]) => [
  entryKey,
  new Map(Object.entries(words).map(([word, age]) => [normalizeWord(word), age])),
]))

type AgedPair = Pick<WordPair, 'wordA' | 'wordB' | 'wordC' | 'anyAge'>

/**
 * The youngest age a word of this entry suits: the entry's own exception, then
 * the word list's age, and 14 for a word nobody rated (safest with children).
 * The group's own words suit every age: the group chose them.
 */
export function getWordAge(word: string, pair: AgedPair): AgeBand {
  if (pair.anyAge === true) return 6
  const key = normalizeWord(word)
  return agesByEntry.get(getPairKey(pair))?.get(key) ?? ageByWord.get(key) ?? 14
}

/** The words of an entry that suit the age band, in list order. Only these are dealt. */
export function getWordsForAge(pair: AgedPair, ageBand: AgeBand): string[] {
  return [pair.wordA, pair.wordB, pair.wordC]
    .filter((word): word is string => typeof word === 'string')
    .filter(word => getWordAge(word, pair) <= ageBand)
}

/** The words of an entry too hard for the age band: never dealt. */
export function getWordsLeftOut(pair: AgedPair, ageBand: AgeBand): string[] {
  return [pair.wordA, pair.wordB, pair.wordC]
    .filter((word): word is string => typeof word === 'string')
    .filter(word => getWordAge(word, pair) > ageBand)
}

/**
 * Every category of the word list, once each: first those named in `order`,
 * in that order, then any other in alphabetical order.
 */
export function getWordCategories(pairs: readonly WordPairEntry[], order: readonly string[] = []): string[] {
  const categories = new Set<string>()
  for (const pair of pairs) {
    if (pair.category) categories.add(pair.category)
  }
  const ordered = order.filter(name => categories.has(name))
  const rest = [...categories].filter(name => !order.includes(name)).sort((a, b) => a.localeCompare(b, 'it'))
  return [...ordered, ...rest]
}

/**
 * The categories turned off; none in a config saved before the choice existed.
 * Only the excluded ones are stored, so a category added in a later version
 * starts on.
 */
export function getExcludedCategories(config: Pick<GameConfig, 'excludedCategories'>): string[] {
  return [...(config.excludedCategories ?? [])]
}

/**
 * The age band of a config; 14 when none was chosen. Saves from before the age
 * bands had Family mode instead: on becomes 10+.
 */
export function getAgeBand(config: Pick<GameConfig, 'ageBand' | 'familyMode'>): AgeBand {
  if (config.ageBand !== undefined) return config.ageBand
  return config.familyMode === true ? 10 : 14
}

export function isPairAllowed(pair: WordPairEntry, filter: PairFilter): boolean {
  if (pair.category !== undefined && filter.excludedCategories.includes(pair.category)) return false
  // A triple with one word too hard for the band is still played, as a pair.
  return getWordsForAge(pair, filter.ageBand).length >= (filter.needsTriple ? 3 : 2)
}

/**
 * Picks an entry never dealt before among those the filter allows.
 * When all of them have been dealt, their keys are forgotten and the deck
 * starts over, without dealing again the entry played last.
 * Returns null when the filter allows no entry at all: the deck is never
 * widened behind the players' back.
 */
export function pickWordPair(
  pairs: readonly WordPairEntry[],
  seenKeys: readonly string[],
  filter: PairFilter,
  random: () => number = Math.random,
): PairPick | null {
  const entries = pairs.map(pair => ({ pair, key: getPairKey(pair) }))
  const knownKeys = new Set(entries.map(entry => entry.key))
  // Entries removed or reworded in a newer version are forgotten.
  let memory = [...new Set(seenKeys)].filter(key => knownKeys.has(key))

  const pool = entries.filter(entry => isPairAllowed(entry.pair, filter))
  if (pool.length === 0) return null

  const seen = new Set(memory)
  let available = pool.filter(entry => !seen.has(entry.key))

  if (available.length === 0) {
    // Only the current deck starts over: entries of excluded categories stay seen.
    const poolKeys = new Set(pool.map(entry => entry.key))
    // The last entry of this deck, even if one from another deck was dealt after it.
    const lastKey = [...memory].reverse().find(key => poolKeys.has(key))
    memory = memory.filter(key => !poolKeys.has(key))
    available = pool.length > 1 ? pool.filter(entry => entry.key !== lastKey) : pool
  }

  const index = Math.min(available.length - 1, Math.floor(random() * available.length))
  const chosen = available[index]
  return { pair: chosen.pair, seenKeys: [...memory, chosen.key] }
}
