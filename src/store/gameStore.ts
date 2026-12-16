import { create } from 'zustand'
import type { Screen, Player, WordPair, GameConfig } from './types'
import { wordPairs } from '../data/wordPairs'
import { shuffle } from '../utils/shuffle'
import { getAgeBand, getExcludedCategories, getWordsForAge, getWordsLeftOut, pickWordPair } from '../utils/pickWordPair'
import { assignRoles } from '../utils/assignRoles'
import { checkWinCondition, clampRoleCounts } from '../utils/winCondition'
import { createKnownWords, isCamaleonteGuessRight } from '../utils/matchWord'
import { toCustomWordPairs, type CustomEntry } from '../utils/customWords'
import { getAliases, getAllAliases } from '../data/wordAliases'
import { canStartNextManche, getMancheNumberForStart, getSessionResultScreen, type MancheStartReason } from '../utils/gameDuration'
import { clearStoredGameSnapshot } from './gameStorage'
import { reportAchievements } from '../lib/playGames'
import { getEliminationAchievements } from '../utils/achievements'
import {
  createInitialGuessSession,
  createInitialVoteSession,
  type GuessSession,
  type VoteSession,
} from './gameSnapshot'
import { calcFinalScores, MIN_PLAYERS, scoresBeforeManche } from '../constants/gameConfig'

interface GameState {
  screen: Screen
  playerNames: string[]
  config: GameConfig
  players: Player[]
  wordPair: WordPair | null
  dealIndex: number
  manche: number
  turno: number
  currentVotes: Record<string, number>
  eliminatedThisTurno: Player | null
  linkedEliminatedThisTurno: Player | null
  camaleonteGuessResult: 'correct' | 'wrong' | null
  camaleonteCorrectIds: string[]
  winner: 'civilians' | 'last_two' | null
  scores: Record<string, number>
  roundScores: Record<string, number>
  riccioStrikeActive: boolean
  postRiccioStrike: boolean
  oracoloRevealActive: boolean
  oracoloRevealedIds: string[]
  /** Entries already dealt on this device (stable keys), kept across games and launches. */
  seenPairKeys: string[]
  /** «Le nostre parole»: entries written by the household, newest first, saved on this phone. */
  customWords: CustomEntry[]
  voteSession: VoteSession
  guessSession: GuessSession
  oracoloPendingRevealId: string | null
  privacyEpoch: number

  goTo: (screen: Screen) => void
  setPlayerNames: (names: string[]) => void
  setConfig: (config: GameConfig) => void
  setCustomWords: (entries: CustomEntry[]) => void
  setVoteSession: (update: Partial<VoteSession> | ((session: VoteSession) => VoteSession)) => void
  setGuessSession: (update: Partial<GuessSession> | ((session: GuessSession) => GuessSession)) => void
  stageOracoloReveal: (targetId: string) => void
  maskSensitiveUi: () => void
  startGame: (reason?: MancheStartReason) => void
  advanceDeal: () => void
  castVote: (votes: Record<string, number>) => void
  confirmElimination: () => void
  riccioStrike: (targetId: string) => void
  oracoloReveal: (targetId: string) => void
  submitCamaleonteGuess: (guess: string) => void
  nextTurno: () => void
  invalidateRound: () => void
  resetGame: () => void
  rematch: () => void
  replayWithSameGroup: () => void
  resetScores: () => void
}

let knownWords: Set<string> | null = null

function getEntryWords(pair: Pick<WordPair, 'wordA' | 'wordB' | 'wordC'>): string[] {
  return [pair.wordA, pair.wordB, pair.wordC].filter((word): word is string => typeof word === 'string')
}

/** Every word of the game and its aliases, built at the first guess; plus the group's own words. */
function getKnownWords(customWords: readonly CustomEntry[]): ReadonlySet<string> {
  knownWords ??= createKnownWords([...wordPairs.flatMap(getEntryWords), ...getAllAliases()])
  if (customWords.length === 0) return knownWords
  return new Set([...knownWords, ...createKnownWords(customWords.flatMap(getEntryWords))])
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'home',
  playerNames: [],
  config: { camaleonteCount: 1, talpaCount: 0, duration: 2, specialRoles: {}, ageBand: 14 },
  players: [],
  wordPair: null,
  dealIndex: 0,
  manche: 0,
  turno: 1,
  currentVotes: {},
  eliminatedThisTurno: null,
  linkedEliminatedThisTurno: null,
  camaleonteGuessResult: null,
  camaleonteCorrectIds: [],
  winner: null,
  scores: {},
  roundScores: {},
  riccioStrikeActive: false,
  postRiccioStrike: false,
  oracoloRevealActive: false,
  oracoloRevealedIds: [],
  seenPairKeys: [],
  customWords: [],
  voteSession: createInitialVoteSession(),
  guessSession: createInitialGuessSession(),
  oracoloPendingRevealId: null,
  privacyEpoch: 0,

  goTo: (screen) => set(state => ({
    screen,
    ...(screen === 'vote' && state.screen !== 'vote'
      ? { voteSession: createInitialVoteSession() }
      : {}),
  })),

  setPlayerNames: (names) => set({ playerNames: names }),

  setConfig: (config) => set({ config }),
  setCustomWords: (entries) => set({ customWords: entries }),

  setVoteSession: (update) => set(state => ({
    voteSession: typeof update === 'function'
      ? update(state.voteSession)
      : { ...state.voteSession, ...update },
  })),

  setGuessSession: (update) => set(state => ({
    guessSession: typeof update === 'function'
      ? update(state.guessSession)
      : { ...state.guessSession, ...update },
  })),

  stageOracoloReveal: (targetId) => set({ oracoloPendingRevealId: targetId }),

  maskSensitiveUi: () => set(state => ({
    privacyEpoch: state.privacyEpoch + 1,
    guessSession: state.screen === 'camaleonte_guess' && state.guessSession.phase === 'input'
      ? { ...state.guessSession, privacyLocked: true }
      : state.guessSession,
  })),

  startGame: (reason = 'initial') => {
    const { playerNames, config: savedConfig, seenPairKeys, customWords, manche, scores, roundScores } = get()
    // A save from before the limit can hold more impostors than the Civili can vote out.
    const [camaleonteCount, talpaCount] = clampRoleCounts(playerNames.length, savedConfig.camaleonteCount, savedConfig.talpaCount)
    const config = { ...savedConfig, camaleonteCount, talpaCount }

    if (reason === 'continue' && !canStartNextManche(manche, playerNames.length, config.duration)) return

    const nextManche = getMancheNumberForStart(manche, reason)
    const ageBand = getAgeBand(config)
    // The group's own entries join the deck like any other: same odds, same memory.
    const pick = pickWordPair([...wordPairs, ...toCustomWordPairs(customWords)], seenPairKeys, {
      needsTriple: config.talpaCount > 1,
      ageBand,
      excludedCategories: getExcludedCategories(config),
    })
    // No entry fits the chosen categories (Setup prevents it; only an old save can
    // get here): back to Setup, which explains what to turn on, instead of
    // dealing words from categories the players left out.
    if (pick === null) {
      set({ screen: 'setup' })
      return
    }
    const { pair: raw, seenKeys } = pick
    // Only the words that suit the youngest player are dealt: a word left out
    // goes to nobody and is never the civilians' word to guess. It is kept so
    // that guessing it still counts as wrong.
    const words = shuffle(getWordsForAge(raw, ageBand))
    const leftOutWords = getWordsLeftOut(raw, ageBand)
    const pair: WordPair = {
      wordA: words[0],
      wordB: words[1],
      wordC: words[2],
      category: raw.category,
      ...(leftOutWords.length > 0 && { leftOutWords }),
    }
    const players = assignRoles(playerNames, config, pair)
    set({
      config,
      players,
      wordPair: pair,
      seenPairKeys: seenKeys,
      dealIndex: 0,
      manche: nextManche,
      turno: 1,
      currentVotes: {},
      eliminatedThisTurno: null,
      linkedEliminatedThisTurno: null,
      camaleonteGuessResult: null,
      camaleonteCorrectIds: [],
      winner: null,
      // A new game starts from zero; a cancelled manche gives back the points it
      // may already have scored (a Camaleonte guess scores before the result).
      scores: reason === 'initial' ? {} : reason === 'invalidate' ? scoresBeforeManche(scores, roundScores) : scores,
      roundScores: {},
      riccioStrikeActive: false,
      postRiccioStrike: false,
      oracoloRevealActive: false,
      oracoloRevealedIds: [],
      voteSession: createInitialVoteSession(),
      guessSession: createInitialGuessSession(),
      oracoloPendingRevealId: null,
      screen: 'deal',
    })
  },

  advanceDeal: () => {
    const { dealIndex, players } = get()
    const next = dealIndex + 1
    if (next >= players.length) {
      set({ screen: 'round' })
    } else {
      set({ dealIndex: next })
    }
  },

  castVote: (votes) => {
    const { players } = get()
    let maxVotes = 0
    let eliminated: Player | null = null
    for (const [id, count] of Object.entries(votes)) {
      if (count > maxVotes) {
        maxVotes = count
        eliminated = players.find(p => p.id === id) ?? null
      }
    }
    set({
      currentVotes: votes,
      eliminatedThisTurno: eliminated,
      voteSession: createInitialVoteSession(),
      screen: 'elimination',
    })
  },

  confirmElimination: () => {
    const { eliminatedThisTurno, players, wordPair, scores, camaleonteCorrectIds, turno, postRiccioStrike, linkedEliminatedThisTurno } = get()
    if (!eliminatedThisTurno) return

    // Post-riccio: elimination already done in riccioStrike(), only handle navigation
    if (postRiccioStrike) {
      set({ postRiccioStrike: false })

      // Compute oracolo upfront — camaleonte guess may return early but oracolo must still activate after
      const isOracolo = eliminatedThisTurno.specialRole === 'oracolo' || linkedEliminatedThisTurno?.specialRole === 'oracolo'
      const oracoloCanReveal = isOracolo && !checkWinCondition(players, players.length)
      if (oracoloCanReveal) {
        set({ oracoloRevealActive: true })
      }

      if (eliminatedThisTurno.role === 'camaleonte' && wordPair) {
        set({ screen: 'camaleonte_guess', camaleonteGuessResult: null, guessSession: createInitialGuessSession() })
        return
      }
      if (linkedEliminatedThisTurno?.role === 'camaleonte' && wordPair) {
        set({ eliminatedThisTurno: linkedEliminatedThisTurno, screen: 'camaleonte_guess', camaleonteGuessResult: null, guessSession: createInitialGuessSession() })
        return
      }

      // Oracolo ability triggers even when eliminated by Riccio (no camaleonte to guess first)
      if (oracoloCanReveal) {
        set({ screen: 'oracolo_reveal' })
        return
      }

      const win = checkWinCondition(players, players.length)
      if (win) {
        const { scores: newScores, roundScores } = calcFinalScores(players, win, new Set(camaleonteCorrectIds), scoresBeforeManche(scores, get().roundScores))
        set({ winner: win, scores: newScores, roundScores, screen: getSessionResultScreen(get().manche, players.length, get().config.duration), eliminatedThisTurno: null, linkedEliminatedThisTurno: null })
      } else {
        set({ screen: 'round', turno: turno + 1, currentVotes: {}, eliminatedThisTurno: null, linkedEliminatedThisTurno: null })
      }
      return
    }

    let updatedPlayers = players.map(p =>
      p.id === eliminatedThisTurno.id ? { ...p, eliminated: true, eliminatedInTurno: turno } : p
    )

    // Romeo & Giulietta linked elimination
    let linkedPartner: Player | null = null
    const sr = eliminatedThisTurno.specialRole
    if (sr === 'romeo' || sr === 'giulietta') {
      const partnerRole = sr === 'romeo' ? 'giulietta' : 'romeo'
      const partner = updatedPlayers.find(p => p.specialRole === partnerRole && !p.eliminated)
      if (partner) {
        linkedPartner = partner
        updatedPlayers = updatedPlayers.map(p =>
          p.id === partner.id ? { ...p, eliminated: true, eliminatedInTurno: turno } : p
        )
      }
    }

    // Check if Riccio ability should activate (voted player OR linked partner)
    // Riccio strikes even on 'last_two' — can invalidate impostor survival by eliminating one
    // Only skips on 'civilians' (all impostors already gone, nothing to change)
    const isRiccio = eliminatedThisTurno.specialRole === 'riccio' || linkedPartner?.specialRole === 'riccio'
    const riccioCanStrike = isRiccio && checkWinCondition(updatedPlayers, players.length) !== 'civilians'

    // Check if Oracolo ability should activate (voted player OR linked partner)
    const isOracolo = eliminatedThisTurno.specialRole === 'oracolo' || linkedPartner?.specialRole === 'oracolo'
    const oracoloCanReveal = isOracolo && !checkWinCondition(updatedPlayers, players.length)

    set({ players: updatedPlayers, linkedEliminatedThisTurno: linkedPartner, riccioStrikeActive: riccioCanStrike, oracoloRevealActive: oracoloCanReveal })

    reportAchievements(getEliminationAchievements({
      eliminated: linkedPartner ? [eliminatedThisTurno, linkedPartner] : [eliminatedThisTurno],
      turno,
      voted: eliminatedThisTurno,
      linked: linkedPartner !== null,
    }))

    // Voted camaleonte gets a guess first (riccio strike will happen after via GuessScreen)
    if (eliminatedThisTurno.role === 'camaleonte' && wordPair) {
      set({ screen: 'camaleonte_guess', camaleonteGuessResult: null, guessSession: createInitialGuessSession() })
      return
    }

    // Linked partner camaleonte also gets a guess
    if (linkedPartner?.role === 'camaleonte' && wordPair) {
      set({ eliminatedThisTurno: linkedPartner, screen: 'camaleonte_guess', camaleonteGuessResult: null, guessSession: createInitialGuessSession() })
      return
    }

    // Riccio strikes before win check
    if (riccioCanStrike) {
      set({ screen: 'riccio_strike' })
      return
    }

    // Oracolo reveals before win check
    if (oracoloCanReveal) {
      set({ screen: 'oracolo_reveal' })
      return
    }

    const win = checkWinCondition(updatedPlayers, players.length)
    if (win) {
      const { scores: newScores, roundScores } = calcFinalScores(updatedPlayers, win, new Set(camaleonteCorrectIds), scoresBeforeManche(scores, get().roundScores))
      set({ winner: win, scores: newScores, roundScores, screen: getSessionResultScreen(get().manche, players.length, get().config.duration), eliminatedThisTurno: null, linkedEliminatedThisTurno: null })
    } else {
      set({ screen: 'round', turno: get().turno + 1, currentVotes: {}, eliminatedThisTurno: null, linkedEliminatedThisTurno: null })
    }
  },

  riccioStrike: (targetId) => {
    const { players, turno } = get()

    let updatedPlayers = players.map(p =>
      p.id === targetId ? { ...p, eliminated: true, eliminatedInTurno: turno } : p
    )

    // R&G linked elimination for target
    const target = updatedPlayers.find(p => p.id === targetId)
    if (!target) return
    let linkedPartner: Player | null = null
    if (target.specialRole === 'romeo' || target.specialRole === 'giulietta') {
      const partnerRole = target.specialRole === 'romeo' ? 'giulietta' : 'romeo'
      const partner = updatedPlayers.find(p => p.specialRole === partnerRole && !p.eliminated)
      if (partner) {
        linkedPartner = partner
        updatedPlayers = updatedPlayers.map(p =>
          p.id === partner.id ? { ...p, eliminated: true, eliminatedInTurno: turno } : p
        )
      }
    }

    reportAchievements([
      'eleganzaDelRiccio',
      ...getEliminationAchievements({
        eliminated: linkedPartner ? [target, linkedPartner] : [target],
        turno,
        voted: null,
        linked: linkedPartner !== null,
      }),
    ])

    // Show elimination screen for the target — navigation handled by confirmElimination()
    set({
      players: updatedPlayers,
      riccioStrikeActive: false,
      postRiccioStrike: true,
      eliminatedThisTurno: target,
      linkedEliminatedThisTurno: linkedPartner,
      screen: 'elimination',
    })
  },

  oracoloReveal: (targetId) => {
    const { players, turno, scores, camaleonteCorrectIds, oracoloRevealedIds } = get()

    reportAchievements(['visioneDallAldila'])

    set({
      oracoloRevealActive: false,
      oracoloRevealedIds: [...oracoloRevealedIds, targetId],
      oracoloPendingRevealId: null,
    })

    const win = checkWinCondition(players, players.length)
    if (win) {
      const { scores: newScores, roundScores } = calcFinalScores(players, win, new Set(camaleonteCorrectIds), scoresBeforeManche(scores, get().roundScores))
      set({ winner: win, scores: newScores, roundScores, screen: getSessionResultScreen(get().manche, players.length, get().config.duration), eliminatedThisTurno: null, linkedEliminatedThisTurno: null })
    } else {
      set({ screen: 'round', turno: turno + 1, currentVotes: {}, eliminatedThisTurno: null, linkedEliminatedThisTurno: null })
    }
  },

  submitCamaleonteGuess: (guess) => {
    const { wordPair, players, scores, camaleonteCorrectIds, eliminatedThisTurno, riccioStrikeActive, customWords } = get()
    if (!wordPair || !eliminatedThisTurno) return

    const isCorrect = isCamaleonteGuessRight(guess, wordPair, getAliases(wordPair.wordA), getKnownWords(customWords))

    if (isCorrect) {
      reportAchievements(['colpoDiCoda'])
      const camaleonteId = eliminatedThisTurno.id
      const newCorrectIds = [...camaleonteCorrectIds, camaleonteId]

      // Defer scoring if Riccio strike is pending — final state not yet determined
      if (!riccioStrikeActive) {
        const win = checkWinCondition(players, players.length)
        if (win) {
          const { scores: finalScores, roundScores } = calcFinalScores(players, win, new Set(newCorrectIds), scoresBeforeManche(scores, get().roundScores))
          set({ camaleonteGuessResult: 'correct', camaleonteCorrectIds: newCorrectIds, winner: win, scores: finalScores, roundScores })
          return
        }
      }
      set({ camaleonteGuessResult: 'correct', camaleonteCorrectIds: newCorrectIds })
    } else {
      // Defer scoring if Riccio strike is pending
      if (!riccioStrikeActive) {
        const win = checkWinCondition(players, players.length)
        if (win) {
          const { scores: newScores, roundScores } = calcFinalScores(players, win, new Set(camaleonteCorrectIds), scoresBeforeManche(scores, get().roundScores))
          set({ camaleonteGuessResult: 'wrong', winner: win, scores: newScores, roundScores })
          return
        }
      }
      set({ camaleonteGuessResult: 'wrong' })
    }
  },

  nextTurno: () => {
    set({
      screen: 'round',
      turno: get().turno + 1,
      currentVotes: {},
      linkedEliminatedThisTurno: null,
      voteSession: createInitialVoteSession(),
      guessSession: createInitialGuessSession(),
      oracoloPendingRevealId: null,
    })
  },

  invalidateRound: () => {
    // The cancelled pair stays in seenPairKeys: it has been seen, so it must not come back.
    get().startGame('invalidate')
  },

  resetGame: () => {
    void clearStoredGameSnapshot().catch(error => {
      console.error('Unable to clear saved game', error)
    })

    set({
      screen: 'home',
      players: [],
      wordPair: null,
      dealIndex: 0,
      manche: 0,
      turno: 1,
      currentVotes: {},
      eliminatedThisTurno: null,
      linkedEliminatedThisTurno: null,
      camaleonteGuessResult: null,
      camaleonteCorrectIds: [],
      winner: null,
      roundScores: {},
      riccioStrikeActive: false,
      postRiccioStrike: false,
      oracoloRevealActive: false,
      oracoloRevealedIds: [],
      scores: {},
      // seenPairKeys survives: pairs already dealt stay excluded in the next games too.
      voteSession: createInitialVoteSession(),
      guessSession: createInitialGuessSession(),
      oracoloPendingRevealId: null,
      privacyEpoch: get().privacyEpoch + 1,
    })
  },

  rematch: () => {
    const { playerNames, manche, config } = get()
    if (!canStartNextManche(manche, playerNames.length, config.duration)) return

    const rotated = [...playerNames.slice(1), playerNames[0]]
    set({ playerNames: rotated })
    get().startGame('continue')
    if (get().screen === 'deal') reportAchievements(['ancoraUna'])
  },

  // New session with the same players and settings: scores restart from zero
  // (startGame does it), while the pairs already played stay excluded.
  replayWithSameGroup: () => {
    const { playerNames } = get()
    if (playerNames.length < MIN_PLAYERS) return

    const rotated = [...playerNames.slice(1), playerNames[0]]
    set({ playerNames: rotated })
    get().startGame('initial')
    if (get().screen === 'deal') reportAchievements(['ancoraUna'])
  },

  resetScores: () => {
    const zeroed = Object.fromEntries(
      Object.keys(get().scores).map(name => [name, 0])
    )
    set({ scores: zeroed })
  },
}))
