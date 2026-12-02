import { useEffect } from 'react'

/**
 * Keeps the screen on while `active`. The browser drops the lock when the app
 * goes to the background, so it is requested again when the app comes back.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return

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
