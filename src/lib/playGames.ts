import { Capacitor, registerPlugin } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { PLAY_GAMES_ACHIEVEMENTS, type AchievementKey } from '../constants/playGamesAchievements'
import {
  getPlayGamesSubmissions,
  parseAchievementProgress,
  recordAchievements,
  type AchievementProgress,
  type SpecialRoleGroup,
} from '../utils/achievements'

/** Native side: android/app/src/main/java/com/falker/camaleonte/PlayGamesPlugin.java */
interface PlayGamesPlugin {
  isAuthenticated(): Promise<{ authenticated: boolean }>
  unlock(options: { id: string }): Promise<void>
  setSteps(options: { id: string; steps: number }): Promise<void>
}

const PlayGames = registerPlugin<PlayGamesPlugin>('PlayGames')
const PROGRESS_KEY = 'camaleonte.achievements'
const ALL_KEYS = Object.keys(PLAY_GAMES_ACHIEVEMENTS) as AchievementKey[]

// Play Games exists only in the Android app: on the web and in the PWA every call is a no-op.
const enabled = Capacitor.getPlatform() === 'android'

let queue: Promise<void> = Promise.resolve()
let progress: AchievementProgress | null = null
let authenticated = false

/** Runs one step at a time; a failure is dropped, so the game never sees it. */
function enqueue(step: () => Promise<void>): void {
  queue = queue.then(step).catch(error => {
    console.warn('Play Games achievements unavailable', error)
  })
}

async function loadProgress(): Promise<AchievementProgress> {
  if (progress === null) {
    const { value } = await Preferences.get({ key: PROGRESS_KEY })
    progress = parseAchievementProgress(value)
  }
  return progress
}

async function submit(current: AchievementProgress, keys: AchievementKey[]): Promise<void> {
  const submissions = getPlayGamesSubmissions(current, keys)
  if (submissions.length === 0) return

  // Not signed in (or Play Games off): the progress waits on the phone for the next launch.
  if (!authenticated) authenticated = (await PlayGames.isAuthenticated()).authenticated
  if (!authenticated) return

  for (const submission of submissions) {
    if (submission.kind === 'unlock') await PlayGames.unlock({ id: submission.id })
    else await PlayGames.setSteps({ id: submission.id, steps: submission.steps })
  }
}

/** Records achievements earned in the game and sends them to Play Games when possible. */
export function reportAchievements(keys: AchievementKey[], roles: SpecialRoleGroup[] = []): void {
  if (!enabled || (keys.length === 0 && roles.length === 0)) return

  enqueue(async () => {
    const result = recordAchievements(await loadProgress(), keys, roles)
    if (result.changed.length === 0) return
    progress = result.progress
    await Preferences.set({ key: PROGRESS_KEY, value: JSON.stringify(result.progress) })
    await submit(result.progress, result.changed)
  })
}

/** Sends everything earned so far: whatever was missed offline or before the ids existed. */
export function syncAchievements(): void {
  if (!enabled) return
  enqueue(async () => submit(await loadProgress(), ALL_KEYS))
}
