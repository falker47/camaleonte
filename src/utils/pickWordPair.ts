import type { WordPairEntry } from '../store/types'

export interface PairFilter {
  /** More than one Talpa: only entries with a third word can be dealt. */
  needsTriple: boolean
  /** Family mode: entries marked notForFamily are left out. */
  familyMode: boolean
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

export function isPairAllowed(pair: WordPairEntry, filter: PairFilter): boolean {
  if (filter.needsTriple && pair.wordC == null) return false
  if (filter.familyMode && pair.notForFamily === true) return false
  return true
}

/**
 * Picks an entry never dealt before among those the filter allows.
 * When all of them have been dealt, their keys are forgotten and the deck
 * starts over, without dealing again the entry played last.
 */
export function pickWordPair(
  pairs: readonly WordPairEntry[],
  seenKeys: readonly string[],
  filter: PairFilter,
  random: () => number = Math.random,
): PairPick {
  const entries = pairs.map(pair => ({ pair, key: getPairKey(pair) }))
  const knownKeys = new Set(entries.map(entry => entry.key))
  // Entries removed or reworded in a newer version are forgotten.
  let memory = [...new Set(seenKeys)].filter(key => knownKeys.has(key))

  const allowed = entries.filter(entry => isPairAllowed(entry.pair, filter))
  const pool = allowed.length > 0 ? allowed : entries

  const seen = new Set(memory)
  let available = pool.filter(entry => !seen.has(entry.key))

  if (available.length === 0) {
    const poolKeys = new Set(pool.map(entry => entry.key))
    const lastKey = memory[memory.length - 1]
    memory = memory.filter(key => !poolKeys.has(key))
    available = pool.length > 1 ? pool.filter(entry => entry.key !== lastKey) : pool
  }

  const index = Math.min(available.length - 1, Math.floor(random() * available.length))
  const chosen = available[index]
  return { pair: chosen.pair, seenKeys: [...memory, chosen.key] }
}
