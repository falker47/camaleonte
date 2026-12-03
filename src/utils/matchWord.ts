import type { WordPair } from '../store/types'

const STOP_WORDS = new Set([
  'di', 'da', 'del', 'della', 'delle', 'dei', 'degli', 'd',
  'con', 'per', 'tra', 'fra', 'a', 'e',
  'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'una', 'uno',
  'the', 'of', 'and',
])

const ARTICLES = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una', 'the'])

/** Minimum length of a single word of a multi-word target that counts as a correct guess. */
const MIN_KEYWORD_LENGTH = 4

export function normalizeWord(s: string): string {
  return s.trim().toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    // Elisions and hyphens become spaces: "l'ombrello" → "l ombrello", "spider-man" → "spider man"
    .replace(/['’`\-.]/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Drops leading articles: "la sirenetta" → "sirenetta". */
function stripArticles(normalized: string): string {
  const words = normalized.split(' ')
  while (words.length > 1 && ARTICLES.has(words[0])) words.shift()
  return words.join(' ')
}

const stripSpaces = (s: string) => s.replace(/\s/g, '')

/**
 * Splits a normalized word into a stem shared by singular and plural forms and
 * its final vowel: "funghi"/"fungo" → "fung", "ciliegie"/"ciliegia" → "cilieg".
 */
function splitInflection(word: string): { stem: string; ending: string } | null {
  const match = /^(.*[^aeiou ])([aeio])$/.exec(word) ?? /^(.*i)([aeo])$/.exec(word)
  if (!match) return null
  let stem = match[1]
  const ending = match[2]
  if (stem.endsWith('i') && stem.length > 2) stem = stem.slice(0, -1) // occhio/occhi, bacio/baci
  if (/[cg]h$/.test(stem)) stem = stem.slice(0, -1) // funghi → fung, cuochi → cuoc
  return { stem, ending }
}

// With a short stem only real singular/plural pairs count, so "sala" does not match "Sale".
const SHORT_STEM_ENDINGS: Record<string, string[]> = {
  o: ['i'],
  i: ['o', 'e'],
  a: ['e', 'i'],
  e: ['i'],
}

function isInflectionOf(guess: string, target: string): boolean {
  const g = splitInflection(guess)
  const t = splitInflection(target)
  if (!g || !t || g.stem !== t.stem || g.stem.length < 3) return false
  if (g.ending === t.ending || g.stem.length >= 4) return true
  return SHORT_STEM_ENDINGS[t.ending]?.includes(g.ending) ?? false
}

/** Damerau-Levenshtein distance (adjacent swaps count as one edit). */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1
  const cols = b.length + 1
  const d: number[][] = Array.from({ length: rows }, (_, i) => {
    const row = new Array<number>(cols).fill(0)
    row[0] = i
    return row
  })
  for (let j = 0; j < cols; j++) d[0][j] = j
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[rows - 1][cols - 1]
}

/** Typos tolerated for a target of this length: none under 5 letters. */
function allowedTypos(length: number): number {
  if (length >= 9) return 2
  if (length >= 5) return 1
  return 0
}

/**
 * How well `guess` names `target`: 0 for a correct guess (exact, plural, article
 * or a significant word of a multi-word target), the number of typos when it is
 * close enough, null when it does not match.
 */
function matchScore(guess: string, target: string, allowKeyword: boolean): number | null {
  if (!guess || !target) return null
  const compactGuess = stripSpaces(guess)
  const compactTarget = stripSpaces(target)

  if (guess === target || compactGuess === compactTarget) return 0
  if (isInflectionOf(guess, target)) return 0

  if (allowKeyword && target.includes(' ')) {
    const keywords = target.split(' ').filter(w => w.length >= MIN_KEYWORD_LENGTH && !STOP_WORDS.has(w))
    if (keywords.some(w => w === compactGuess || isInflectionOf(compactGuess, w))) return 0
  }

  const typos = editDistance(compactGuess, compactTarget)
  return typos <= allowedTypos(compactTarget.length) ? typos : null
}

/**
 * Checks the Camaleonte's guess against the civilians' word and its aliases.
 * A guess that fits one of `otherWords` (the Talpa words of the same pair) at
 * least as well is rejected.
 */
export function isWordMatch(
  guess: string,
  target: string,
  aliases: string[] = [],
  otherWords: string[] = [],
): boolean {
  const normalizedGuess = stripArticles(normalizeWord(guess))
  if (!normalizedGuess) return false

  const scores = [
    matchScore(normalizedGuess, stripArticles(normalizeWord(target)), true),
    ...aliases.map(alias => matchScore(normalizedGuess, stripArticles(normalizeWord(alias)), false)),
  ].filter((score): score is number => score !== null)
  if (scores.length === 0) return false
  const best = Math.min(...scores)

  return otherWords.every(word => {
    const score = matchScore(normalizedGuess, stripArticles(normalizeWord(word)), true)
    return score === null || score > best
  })
}

/**
 * The Camaleonte's guess for the pair dealt: wordA is the civilians' word. The
 * Talpa words, and the words the age band left out, count as wrong answers.
 */
export function isCamaleonteGuessRight(guess: string, pair: WordPair, aliases: string[] = []): boolean {
  const otherWords = [pair.wordB, pair.wordC, ...(pair.leftOutWords ?? [])]
    .filter((word): word is string => typeof word === 'string')
  return isWordMatch(guess, pair.wordA, aliases, otherWords)
}
