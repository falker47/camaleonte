import type { GameConfig, WordPairEntry } from '../store/types'

export interface PairFilter {
  /** More than one Talpa: only entries with a third word can be dealt. */
  needsTriple: boolean
  /** Family mode: entries marked notForFamily are left out. */
  familyMode: boolean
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
    .map(word => word.trim().replace(/\s+/g, ' ').toLocaleLowerCase('it'))
    .filter(word => word.length > 0)
    .sort()
    .join('|')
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

export function isPairAllowed(pair: WordPairEntry, filter: PairFilter): boolean {
  if (filter.needsTriple && pair.wordC == null) return false
  if (filter.familyMode && pair.notForFamily === true) return false
  if (pair.category !== undefined && filter.excludedCategories.includes(pair.category)) return false
  return true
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
    const lastKey = memory[memory.length - 1]
    memory = memory.filter(key => !poolKeys.has(key))
    available = pool.length > 1 ? pool.filter(entry => entry.key !== lastKey) : pool
  }

  const index = Math.min(available.length - 1, Math.floor(random() * available.length))
  const chosen = available[index]
  return { pair: chosen.pair, seenKeys: [...memory, chosen.key] }
}
