import { useEffect, useRef } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useGameStore } from '../store/gameStore'
import { isTieBreakInProgress } from '../store/gameSnapshot'
import type { Screen } from '../store/types'
import { closeTopOverlay, hasOpenOverlay } from './useBackClose'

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

/**
 * Handles the Android/browser back button: closes the open overlay first, then
 * navigates back in-game where logical, otherwise requests a quit confirmation.
 * At Home the Android app goes to the background, as any Android app does.
 *
 * On the web a single history entry guards the game screens, so the history
 * does not grow with every screen change.
 */
export function useBackGuard(onRequestQuit: () => void) {
  const screen = useGameStore(s => s.screen)
  const handleBackRef = useRef<() => void>(() => {})

  useEffect(() => {
    handleBackRef.current = () => {
      if (closeTopOverlay()) return
      const { screen: current, voteSession } = useGameStore.getState()
      if (current === 'home') {
        if (isNative) void App.minimizeApp()
        return
      }
      const backTarget = current === 'vote' && isTieBreakInProgress(voteSession)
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

  // Web: keep one guard entry on top of the history while a game screen is shown
  useEffect(() => {
    if (isNative) return
    if (screen !== 'home' && !isGuardEntry()) {
      history.pushState({ camaleonteGuard: true }, '')
    } else if (screen === 'home' && isGuardEntry()) {
      // Back at Home: drop the guard so the next back leaves the page
      history.back()
    }
  }, [screen])

  useEffect(() => {
    if (isNative) return
    function handlePopState() {
      if (useGameStore.getState().screen === 'home' && !hasOpenOverlay()) return
      handleBackRef.current()
      if (useGameStore.getState().screen !== 'home' && !isGuardEntry()) {
        history.pushState({ camaleonteGuard: true }, '')
      }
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
