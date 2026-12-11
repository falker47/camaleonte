import type { WordPairEntry } from '../store/types'
// With the extension: the test build runs this file in Node, which needs it.
import { getPairKey, normalizeWord } from './pickWordPair.js'

/** The eighth category: entries the group writes, saved only on this phone. */
export const CUSTOM_CATEGORY = 'Le nostre parole'
export const MAX_CUSTOM_WORD_LENGTH = 30
export const MAX_CUSTOM_ENTRIES = 100

/** An entry written by the group: two words, a third for games with two Talpe. */
export interface CustomEntry {
  wordA: string
  wordB: string
  wordC?: string
}

// The Camaleonte guess keyboard has letters and space only: apostrophes and
// hyphens are ignored by the match, anything else could never be typed.
const LETTERS = /^[\p{L}'’ -]+$/u

function tidy(word: string): string {
  return word.trim().replace(/\s+/g, ' ')
}

function checkEntry(entries: readonly CustomEntry[], words: readonly string[]): CustomEntry | string {
  const [wordA = '', wordB = '', wordC = ''] = words.map(tidy)
  if (wordA.length === 0 || wordB.length === 0) return 'Scrivi almeno due parole.'
  const chosen = [wordA, wordB, wordC].filter(word => word.length > 0)
  if (chosen.some(word => word.length > MAX_CUSTOM_WORD_LENGTH)) return `Al massimo ${MAX_CUSTOM_WORD_LENGTH} lettere per parola.`
  if (chosen.some(word => !LETTERS.test(word))) return 'Solo lettere: il Camaleonte deve poterla scrivere.'
  if (new Set(chosen.map(normalizeWord)).size < chosen.length) return 'Le parole devono essere diverse.'
  const entry: CustomEntry = { wordA, wordB, ...(wordC && { wordC }) }
  const key = getPairKey(entry)
  if (entries.some(other => getPairKey(other) === key)) return 'Questa voce c\'è già.'
  return entry
}

/** Adds the words typed in the editor as a new entry, first in the list, or says what is wrong. */
export function addCustomEntry(entries: readonly CustomEntry[], words: readonly string[]): { entries: CustomEntry[] } | { error: string } {
  if (entries.length >= MAX_CUSTOM_ENTRIES) return { error: `Al massimo ${MAX_CUSTOM_ENTRIES} voci: togline qualcuna.` }
  const entry = checkEntry(entries, words)
  return typeof entry === 'string' ? { error: entry } : { entries: [entry, ...entries] }
}

export function serializeCustomWords(entries: readonly CustomEntry[]): string {
  return JSON.stringify({ version: 1, entries })
}

/** Missing, broken or foreign data means no entries; an entry that is not valid is dropped. */
export function parseCustomWords(raw: string | null): CustomEntry[] {
  if (raw === null) return []
  try {
    const input: unknown = JSON.parse(raw)
    if (typeof input !== 'object' || input === null || !('version' in input) || input.version !== 1) return []
    if (!('entries' in input) || !Array.isArray(input.entries)) return []
    const entries: CustomEntry[] = []
    for (const item of input.entries.slice(0, MAX_CUSTOM_ENTRIES)) {
      if (typeof item !== 'object' || item === null) continue
      const { wordA, wordB, wordC } = item as Record<string, unknown>
      if (typeof wordA !== 'string' || typeof wordB !== 'string' || (wordC !== undefined && typeof wordC !== 'string')) continue
      const entry = checkEntry(entries, [wordA, wordB, wordC ?? ''])
      if (typeof entry !== 'string') entries.push(entry)
    }
    return entries
  } catch {
    return []
  }
}

/**
 * The categories really turned off. With «Le nostre parole» empty, a group that kept only
 * our words on would have nothing left: the other categories come back on, so an empty
 * category never blocks the start.
 */
export function getActiveExclusions(excluded: readonly string[], builtIn: readonly string[], hasCustomWords: boolean): string[] {
  if (hasCustomWords || !builtIn.every(name => excluded.includes(name))) return [...excluded]
  return excluded.filter(name => !builtIn.includes(name))
}

/** The entries as the deck deals them: their own category, good for every age. */
export function toCustomWordPairs(entries: readonly CustomEntry[]): WordPairEntry[] {
  return entries.map(entry => ({ ...entry, category: CUSTOM_CATEGORY, anyAge: true }))
}
