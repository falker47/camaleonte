import { Preferences } from '@capacitor/preferences'

const GAME_SNAPSHOT_KEY = 'camaleonte.active-game'
const LAST_GROUP_KEY = 'camaleonte.last-group'
const SEEN_PAIRS_KEY = 'camaleonte.seen-pairs'
// «Le nostre parole»: the household's own entries, apart from games and groups.
const CUSTOM_WORDS_KEY = 'camaleonte.custom-words'

let writeQueue: Promise<void> = Promise.resolve()

function enqueueWrite(operation: () => Promise<void>): Promise<void> {
  writeQueue = writeQueue
    .catch(() => {})
    .then(operation)
  return writeQueue
}

export async function readStoredGameSnapshot(): Promise<string | null> {
  await writeQueue.catch(() => {})
  const { value } = await Preferences.get({ key: GAME_SNAPSHOT_KEY })
  return value
}

export function writeStoredGameSnapshot(value: string): Promise<void> {
  return enqueueWrite(() => Preferences.set({ key: GAME_SNAPSHOT_KEY, value }))
}

export function clearStoredGameSnapshot(): Promise<void> {
  return enqueueWrite(() => Preferences.remove({ key: GAME_SNAPSHOT_KEY }))
}

export async function readStoredLastGroup(): Promise<string | null> {
  const { value } = await Preferences.get({ key: LAST_GROUP_KEY })
  return value
}

export function writeStoredLastGroup(value: string): Promise<void> {
  return Preferences.set({ key: LAST_GROUP_KEY, value })
}

export async function readStoredSeenPairs(): Promise<string | null> {
  const { value } = await Preferences.get({ key: SEEN_PAIRS_KEY })
  return value
}

export function writeStoredSeenPairs(value: string): Promise<void> {
  return enqueueWrite(() => Preferences.set({ key: SEEN_PAIRS_KEY, value }))
}

export async function readStoredCustomWords(): Promise<string | null> {
  const { value } = await Preferences.get({ key: CUSTOM_WORDS_KEY })
  return value
}

export function writeStoredCustomWords(value: string): Promise<void> {
  return enqueueWrite(() => Preferences.set({ key: CUSTOM_WORDS_KEY, value }))
}
