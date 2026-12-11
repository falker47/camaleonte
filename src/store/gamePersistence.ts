import { useGameStore } from './gameStore'
import type { GameConfig } from './types'
import {
  createGameSnapshot,
  getSavedGameSummary,
  parseGameSnapshot,
  parseLastGroup,
  parseSeenPairs,
  serializeGameSnapshot,
  serializeLastGroup,
  serializeSeenPairs,
  type PersistedGameState,
  type SavedGameSummary,
} from './gameSnapshot'
import { parseCustomWords, serializeCustomWords } from '../utils/customWords'
import {
  clearStoredGameSnapshot,
  readStoredCustomWords,
  readStoredGameSnapshot,
  readStoredLastGroup,
  readStoredSeenPairs,
  writeStoredCustomWords,
  writeStoredGameSnapshot,
  writeStoredLastGroup,
  writeStoredSeenPairs,
} from './gameStorage'

let persistenceStarted = false
let restoringSnapshot = false
// Until the stored memory has been read, saving would overwrite it with a shorter list.
let seenPairsRestored = false
// Same for «Le nostre parole»: an empty list must not replace the saved one.
let customWordsRestored = false

function isPersistableGameState(state: ReturnType<typeof useGameStore.getState>): boolean {
  return state.screen !== 'home'
    && state.screen !== 'setup'
    && state.players.length >= 3
    && state.wordPair !== null
}

function toPersistedGameState(state: ReturnType<typeof useGameStore.getState>): PersistedGameState | null {
  if (!isPersistableGameState(state) || state.wordPair === null || state.screen === 'home' || state.screen === 'setup') {
    return null
  }

  return {
    screen: state.screen,
    playerNames: [...state.playerNames],
    config: {
      ...state.config,
      specialRoles: state.config.specialRoles ? { ...state.config.specialRoles } : undefined,
    },
    players: state.players.map(player => ({ ...player })),
    wordPair: { ...state.wordPair },
    dealIndex: state.dealIndex,
    manche: state.manche,
    turno: state.turno,
    eliminatedThisTurnoId: state.eliminatedThisTurno?.id ?? null,
    linkedEliminatedThisTurnoId: state.linkedEliminatedThisTurno?.id ?? null,
    camaleonteGuessResult: state.camaleonteGuessResult,
    camaleonteCorrectIds: [...state.camaleonteCorrectIds],
    winner: state.winner,
    scores: { ...state.scores },
    roundScores: { ...state.roundScores },
    riccioStrikeActive: state.riccioStrikeActive,
    postRiccioStrike: state.postRiccioStrike,
    oracoloRevealActive: state.oracoloRevealActive,
    oracoloRevealedIds: [...state.oracoloRevealedIds],
    voteSession: {
      votes: { ...state.voteSession.votes },
      voteHistory: [...state.voteSession.voteHistory],
      tieBreakIds: state.voteSession.tieBreakIds ? [...state.voteSession.tieBreakIds] : null,
      pendingDrawIds: state.voteSession.pendingDrawIds ? [...state.voteSession.pendingDrawIds] : null,
      randomPickId: state.voteSession.randomPickId,
    },
    guessSession: { ...state.guessSession },
    oracoloPendingRevealId: state.oracoloPendingRevealId,
  }
}

function persistState(state: ReturnType<typeof useGameStore.getState>): Promise<void> {
  const persistedState = toPersistedGameState(state)
  if (!persistedState) return Promise.resolve()

  const snapshot = createGameSnapshot(persistedState)
  return writeStoredGameSnapshot(serializeGameSnapshot(snapshot))
}

async function readValidSnapshot() {
  const raw = await readStoredGameSnapshot()
  if (raw === null) return null

  const snapshot = parseGameSnapshot(raw)
  if (snapshot) return snapshot

  await clearStoredGameSnapshot()
  return null
}

export function startGamePersistence(): void {
  if (persistenceStarted) return
  persistenceStarted = true

  useGameStore.subscribe(state => {
    if (restoringSnapshot) return
    void persistState(state).catch(error => {
      console.error('Unable to save game snapshot', error)
    })
  })

  useGameStore.subscribe((state, previous) => {
    if (!seenPairsRestored || state.seenPairKeys === previous.seenPairKeys) return
    saveSeenPairs(state.seenPairKeys)
  })

  useGameStore.subscribe((state, previous) => {
    if (!customWordsRestored || state.customWords === previous.customWords) return
    void writeStoredCustomWords(serializeCustomWords(state.customWords)).catch(error => {
      console.error('Unable to save our words', error)
    })
  })

  void restoreCustomWords().catch(error => {
    console.error('Unable to restore our words', error)
  })

  void restoreLastGroup().catch(error => {
    console.error('Unable to restore last group', error)
  })

  void restoreSeenPairs().catch(error => {
    console.error('Unable to restore dealt pairs', error)
  })
}

function saveSeenPairs(keys: string[]): void {
  void writeStoredSeenPairs(serializeSeenPairs(keys)).catch(error => {
    console.error('Unable to save dealt pairs', error)
  })
}

/** Brings back the pairs dealt in earlier launches, so they are not dealt again soon. */
async function restoreSeenPairs(): Promise<void> {
  const stored = parseSeenPairs(await readStoredSeenPairs())
  // A game started before the read finished keeps its pair, as the most recent one.
  const current = useGameStore.getState().seenPairKeys
  const merged = [...stored.filter(key => !current.includes(key)), ...current]
  useGameStore.setState({ seenPairKeys: merged })
  seenPairsRestored = true
  if (current.length > 0) saveSeenPairs(merged)
}

/** Brings back «Le nostre parole»; entries added before the read finished stay first. */
async function restoreCustomWords(): Promise<void> {
  const stored = parseCustomWords(await readStoredCustomWords())
  const current = useGameStore.getState().customWords
  if (current.length === 0) {
    useGameStore.setState({ customWords: stored })
    customWordsRestored = true
    return
  }
  customWordsRestored = true
  const merged = parseCustomWords(serializeCustomWords([...current, ...stored]))
  useGameStore.getState().setCustomWords(merged)
}

/** Remembers who played last, so Setup can start from the same group next time. */
export function rememberLastGroup(names: string[], config: GameConfig): void {
  void writeStoredLastGroup(serializeLastGroup({ names, config })).catch(error => {
    console.error('Unable to save last group', error)
  })
}

async function restoreLastGroup(): Promise<void> {
  const group = parseLastGroup(await readStoredLastGroup())
  // A game restored or started meanwhile already owns the store.
  if (!group || useGameStore.getState().playerNames.length > 0) return
  useGameStore.setState({ playerNames: group.names, config: group.config })
}

export async function flushGamePersistence(): Promise<void> {
  if (restoringSnapshot) return
  await persistState(useGameStore.getState())
}

export async function getSavedGame(): Promise<SavedGameSummary | null> {
  const snapshot = await readValidSnapshot()
  return snapshot ? getSavedGameSummary(snapshot) : null
}

export async function restoreSavedGame(): Promise<boolean> {
  const snapshot = await readValidSnapshot()
  if (!snapshot) return false

  const persisted = snapshot.state
  const players = persisted.players.map(player => ({ ...player }))
  const playersById = new Map(players.map(player => [player.id, player]))

  restoringSnapshot = true
  try {
    useGameStore.setState(current => ({
      screen: persisted.screen,
      playerNames: [...persisted.playerNames],
      config: {
        ...persisted.config,
        specialRoles: persisted.config.specialRoles ? { ...persisted.config.specialRoles } : undefined,
      },
      players,
      wordPair: { ...persisted.wordPair },
      dealIndex: persisted.dealIndex,
      manche: persisted.manche,
      turno: persisted.turno,
      currentVotes: {},
      eliminatedThisTurno: persisted.eliminatedThisTurnoId
        ? playersById.get(persisted.eliminatedThisTurnoId) ?? null
        : null,
      linkedEliminatedThisTurno: persisted.linkedEliminatedThisTurnoId
        ? playersById.get(persisted.linkedEliminatedThisTurnoId) ?? null
        : null,
      camaleonteGuessResult: persisted.camaleonteGuessResult,
      camaleonteCorrectIds: [...persisted.camaleonteCorrectIds],
      winner: persisted.winner,
      scores: { ...persisted.scores },
      roundScores: { ...persisted.roundScores },
      riccioStrikeActive: persisted.riccioStrikeActive,
      postRiccioStrike: persisted.postRiccioStrike,
      oracoloRevealActive: persisted.oracoloRevealActive,
      oracoloRevealedIds: [...persisted.oracoloRevealedIds],
      voteSession: {
        votes: { ...persisted.voteSession.votes },
        voteHistory: [...persisted.voteSession.voteHistory],
        tieBreakIds: persisted.voteSession.tieBreakIds ? [...persisted.voteSession.tieBreakIds] : null,
        pendingDrawIds: persisted.voteSession.pendingDrawIds ? [...persisted.voteSession.pendingDrawIds] : null,
        randomPickId: persisted.voteSession.randomPickId,
      },
      guessSession: {
        ...persisted.guessSession,
        privacyLocked: persisted.guessSession.phase === 'input'
          ? true
          : persisted.guessSession.privacyLocked,
      },
      oracoloPendingRevealId: persisted.oracoloPendingRevealId,
      privacyEpoch: current.privacyEpoch + 1,
    }))
  } finally {
    restoringSnapshot = false
  }

  await persistState(useGameStore.getState())
  return true
}

export async function discardSavedGame(): Promise<void> {
  await clearStoredGameSnapshot()
}
