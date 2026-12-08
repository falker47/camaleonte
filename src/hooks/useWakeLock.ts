import { useEffect } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'

/** Native side: android/app/src/main/java/com/falker/camaleonte/KeepAwakePlugin.java */
const KeepAwake = registerPlugin<{ set(options: { on: boolean }): Promise<void> }>('KeepAwake')

// The Android WebView has no Screen Wake Lock API: the app keeps the screen on natively.
const native = Capacitor.getPlatform() === 'android'

/**
 * Keeps the screen on while `active`. The browser drops the lock when the app
 * goes to the background, so it is requested again when the app comes back.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return

    if (native) {
      void KeepAwake.set({ on: true }).catch(() => {})
      return () => { void KeepAwake.set({ on: false }).catch(() => {}) }
    }

    if (!('wakeLock' in navigator)) return

    let lock: WakeLockSentinel | null = null
    let cancelled = false

    const request = () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      navigator.wakeLock.request('screen').then(sentinel => {
        if (cancelled) void sentinel.release().catch(() => {})
        else lock = sentinel
      }).catch(() => {})
    }

    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release().catch(() => {})
    }
  }, [active])
}
