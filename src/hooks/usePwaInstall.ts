import { useSyncExternalStore } from 'react'
import { canInstallApp, promptInstall, subscribeInstallPrompt } from '../lib/installPrompt'

/** The install offer stays available across screens: the event is captured in main.tsx. */
export function usePwaInstall() {
  const canInstall = useSyncExternalStore(subscribeInstallPrompt, canInstallApp)
  return { canInstall, install: promptInstall }
}
