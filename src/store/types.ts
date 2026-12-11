export type Role = 'civile' | 'talpa' | 'camaleonte'

export type SpecialRole = 'buffone' | 'eterno' | 'duellante' | 'romeo' | 'giulietta' | 'riccio' | 'oracolo'

export type GameDuration = 1 | 2 | 3 | 'unlimited'

/** Age of the youngest player: a word is dealt only if it suits that age. */
export type AgeBand = 6 | 10 | 14

export type Screen =
  | 'home'
  | 'setup'
  | 'deal'
  | 'round'
  | 'vote'
  | 'elimination'
  | 'camaleonte_guess'
  | 'riccio_strike'
  | 'oracolo_reveal'
  | 'result'
  | 'final_result'

export interface Player {
  id: string
  name: string
  role: Role
  specialRole?: SpecialRole
  word: string | null
  eliminated: boolean
  eliminatedInTurno: number | null
  duelOpponentId?: string
}

export interface WordPair {
  wordA: string
  wordB: string
  wordC?: string
  category?: string
  /** Written by the group («Le nostre parole»): nobody rated it, it is dealt at every age. */
  anyAge?: boolean
  /**
   * Only on the pair dealt: words of the entry the age band left out. Nobody
   * gets them, but a Camaleonte guess that is one of them is still wrong.
   */
  leftOutWords?: string[]
}

/** An entry of the word list: a pair or triple. Word ages are in wordAges.ts. */
export type WordPairEntry = WordPair

export interface GameConfig {
  camaleonteCount: number
  talpaCount: number
  duration: GameDuration
  specialRoles?: { buffone?: boolean; eterno?: boolean; duellanti?: boolean; romeoGiulietta?: boolean; riccio?: boolean; oracolo?: boolean }
  /** Age of the youngest player: only words that suit it are dealt. Missing means 14. */
  ageBand?: AgeBand
  /**
   * @deprecated Read only from saves made before the age bands (on means 10+);
   * never written. Use getAgeBand.
   */
  familyMode?: boolean
  /** Word categories turned off in Setup. Missing means none. */
  excludedCategories?: string[]
  /** The Camaleonte's card shows the category of the word. Missing means off. */
  categoryHint?: boolean
}
