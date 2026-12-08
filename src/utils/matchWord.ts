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
 * its final vowel: "funghi"/"fungo" → "fung", "ciliegie"/"ciliegia" → "ciliegi".
 */
function splitInflection(word: string): { stem: string; ending: string; hard: boolean } | null {
  const match = /^(.*[^aeiou ])([aeio])$/.exec(word) ?? /^(.*i)([aeo])$/.exec(word)
  if (!match) return null
  let stem = match[1]
  const ending = match[2]
  // occhio/occhi, bacio/baci; not camicia, or "camice" would look like its plural
  if (stem.endsWith('i') && stem.length > 2 && ending === 'o') stem = stem.slice(0, -1)
  const hard = /[cg]h$/.test(stem)
  if (hard) stem = stem.slice(0, -1) // funghi → fung, cuochi → cuoc
  return { stem, ending, hard }
}

// -ca and -ga make -che and -ghe: bocca/bocche, but Bocce is another word.
const isSoftFeminineE = (word: { stem: string; ending: string; hard: boolean }, other: { ending: string }) =>
  word.ending === 'e' && other.ending === 'a' && !word.hard && /[cg]$/.test(word.stem)

// With a short stem only real singular/plural pairs count, so "sala" does not match "Sale".
const SHORT_STEM_ENDINGS: Record<string, string[]> = {
  o: ['i'],
  i: ['o', 'e'],
  a: ['e', 'i'],
  e: ['i'],
}

/**
 * 'plural' for singular and plural of the same word (fungo/funghi), 'variant'
 * for another ending of a longer stem (maestro/maestra, but also porto/porta).
 */
function inflectionKind(guess: string, target: string): 'plural' | 'variant' | null {
  const g = splitInflection(guess)
  const t = splitInflection(target)
  if (!g || !t) return null
  if (g.stem === t.stem && g.stem.length >= 3) {
    const plural = g.ending === t.ending || (SHORT_STEM_ENDINGS[t.ending]?.includes(g.ending) ?? false)
    if (plural && !isSoftFeminineE(g, t) && !isSoftFeminineE(t, g)) return 'plural'
    return g.stem.length >= 4 ? 'variant' : null
  }
  // arancia/arance, valigia/valige: the i can fall in the plural. Only a variant,
  // since camicia/camice are two different words.
  const gStem = dropFinalI(g.stem)
  const tStem = dropFinalI(t.stem)
  if (gStem === tStem && gStem.length >= 4 && (gStem !== g.stem || tStem !== t.stem)) return 'variant'
  return null
}

const dropFinalI = (stem: string) => (stem.endsWith('i') && stem.length > 3 ? stem.slice(0, -1) : stem)

// A variant counts like a near-miss: accepted, unless it is another word of the game.
const VARIANT_SCORE = 0.5

function inflectionScore(guess: string, target: string): number | null {
  const kind = inflectionKind(guess, target)
  return kind === 'plural' ? 0 : kind === 'variant' ? VARIANT_SCORE : null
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
 * or a significant word of a multi-word target), 0.5 for another ending of the
 * same stem, the number of typos when it is close enough, null otherwise.
 */
function matchScore(guess: string, target: string, allowKeyword: boolean): number | null {
  if (!guess || !target) return null
  const compactGuess = stripSpaces(guess)
  const compactTarget = stripSpaces(target)

  if (guess === target || compactGuess === compactTarget) return 0
  const inflection = inflectionScore(guess, target)
  if (inflection !== null) return inflection

  if (allowKeyword && target.includes(' ')) {
    const keywords = target.split(' ').filter(w => w.length >= MIN_KEYWORD_LENGTH && !STOP_WORDS.has(w))
    if (keywords.includes(compactGuess)) return 0
    const keywordScores = keywords
      .map(w => inflectionScore(compactGuess, w))
      .filter((score): score is number => score !== null)
    if (keywordScores.length > 0) return Math.min(...keywordScores)
  }

  const typos = editDistance(compactGuess, compactTarget)
  return typos <= allowedTypos(compactTarget.length) ? typos : null
}

/** The words of the game and their aliases, normalized as guesses are. */
export function createKnownWords(words: Iterable<string>): Set<string> {
  const known = new Set<string>()
  for (const word of words) {
    const normalized = stripArticles(normalizeWord(word))
    if (normalized) known.add(normalized)
  }
  return known
}

/** The guess is a word of the game, or its plural: a variant like maestra does not count. */
function isKnownWord(guess: string, knownWords: ReadonlySet<string>): boolean {
  if (knownWords.has(guess)) return true
  for (const word of knownWords) {
    if (inflectionKind(guess, word) === 'plural') return true
  }
  return false
}

/**
 * Checks the Camaleonte's guess against the civilians' word and its aliases.
 * A guess that fits one of `otherWords` (the Talpa words of the same pair) at
 * least as well is rejected, and so is a typo match that is itself another
 * word of the game (`knownWords`): "Polpo" is not a typo of "Pollo".
 */
export function isWordMatch(
  guess: string,
  target: string,
  aliases: string[] = [],
  otherWords: string[] = [],
  knownWords?: ReadonlySet<string>,
): boolean {
  const normalizedGuess = stripArticles(normalizeWord(guess))
  if (!normalizedGuess) return false
  const normalizedTarget = stripArticles(normalizeWord(target))
  // The word itself always wins, even when it is also the plural of a keyword
  // of another word (Scale, with Scala mobile in the same entry).
  if (normalizedGuess === normalizedTarget) return true

  const scores = [
    matchScore(normalizedGuess, normalizedTarget, true),
    ...aliases.map(alias => matchScore(normalizedGuess, stripArticles(normalizeWord(alias)), false)),
  ].filter((score): score is number => score !== null)
  if (scores.length === 0) return false
  const best = Math.min(...scores)
  if (best > 0 && knownWords && isKnownWord(normalizedGuess, knownWords)) return false

  return otherWords.every(word => {
    const score = matchScore(normalizedGuess, stripArticles(normalizeWord(word)), true)
    return score === null || score > best
  })
}

/**
 * The Camaleonte's guess for the pair dealt: wordA is the civilians' word. The
 * Talpa words, and the words the age band left out, count as wrong answers.
 */
export function isCamaleonteGuessRight(
  guess: string,
  pair: WordPair,
  aliases: string[] = [],
  knownWords?: ReadonlySet<string>,
): boolean {
  const otherWords = [pair.wordB, pair.wordC, ...(pair.leftOutWords ?? [])]
    .filter((word): word is string => typeof word === 'string')
  return isWordMatch(guess, pair.wordA, aliases, otherWords, knownWords)
}
