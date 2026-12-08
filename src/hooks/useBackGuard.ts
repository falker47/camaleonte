import { useEffect, useRef } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useGameStore } from '../store/gameStore'
import { isTieBreakInProgress } from '../store/gameSnapshot'
import type { Screen } from '../store/types'
import { closeTopOverlay, hasOpenOverlay, onOverlaysChange } from './useBackClose'

/** Screens where back navigates to a previous in-game screen */
const BACK_NAV: Partial<Record<Screen, Screen>> = {
  setup: 'home',
  deal: 'setup',
  vote: 'round',
}

const isNative = Capacitor.isNativePlatform()

function isGuardEntry(): boolean {
  return (history.state as { camaleonteGuard?: boolean } | null)?.camaleonteGuard === true
}

/** A game screen, or an open dialog at Home: back must stay in the app. */
function needsGuard(): boolean {
  return useGameStore.getState().screen !== 'home' || hasOpenOverlay()
}

// Set while our own history.back() (dropping the guard) has not landed yet.
let backPending = false

/** Web: one guard entry on top of the history exactly while `needsGuard()`. */
function syncGuard() {
  if (needsGuard()) {
    if (!isGuardEntry()) history.pushState({ camaleonteGuard: true }, '')
  } else if (isGuardEntry() && !backPending) {
    // Nothing left to guard: drop the entry so the next back leaves the page
    backPending = true
    history.back()
  }
}

/**
 * Handles the Android/browser back button: closes the open overlay first, then
 * navigates back in-game where logical, otherwise requests a quit confirmation.
 * At Home the Android app goes to the background, as any Android app does.
 *
 * On the web a single history entry guards the game screens and the dialogs
 * opened at Home, so the history does not grow with every screen change.
 */
export function useBackGuard(onRequestQuit: () => void) {
  const screen = useGameStore(s => s.screen)
  const handleBackRef = useRef<() => void>(() => {})

  useEffect(() => {
    handleBackRef.current = () => {
      if (closeTopOverlay()) return
      const { screen: current, voteSession, manche } = useGameStore.getState()
      if (current === 'home') {
        if (isNative) void App.minimizeApp()
        return
      }
      // Back to Setup only while dealing the first manche: later, Setup would
      // start a new game and throw away the ones already played.
      const backTarget = (current === 'vote' && isTieBreakInProgress(voteSession)) || (current === 'deal' && manche > 1)
        ? undefined
        : BACK_NAV[current]
      if (backTarget) {
        useGameStore.getState().goTo(backTarget)
      } else {
        onRequestQuit()
      }
    }
  })

  // Android: the native back button
  useEffect(() => {
    if (!isNative) return
    const listener = App.addListener('backButton', () => handleBackRef.current())
    return () => {
      void listener.then(handle => handle.remove())
    }
  }, [])

  // Web: after a reload the guard of the previous visit is still on top, and
  // going back from it would leave the page. It must come before the next effect.
  useEffect(() => {
    if (!isNative && !needsGuard() && isGuardEntry()) history.replaceState(null, '')
  }, [])

  // Web: keep the guard entry in step with the screen and the open dialogs
  useEffect(() => {
    if (!isNative) syncGuard()
  }, [screen])

  useEffect(() => (isNative ? undefined : onOverlaysChange(syncGuard)), [])

  useEffect(() => {
    if (isNative) return
    function handlePopState() {
      if (backPending) {
        backPending = false
        syncGuard()
        return
      }
      if (!needsGuard()) return
      handleBackRef.current()
      // At Home only dialogs need the guard: closing one updates it by itself.
      if (useGameStore.getState().screen !== 'home') syncGuard()
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Esc closes the open dialog (hardware keyboards, desktop browsers)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && closeTopOverlay()) e.preventDefault()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // beforeunload warning when a game is in progress
  useEffect(() => {
    if (screen === 'home') return

    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [screen])
}
