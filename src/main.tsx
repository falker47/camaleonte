import { Capacitor } from '@capacitor/core'
import { prepareLaunch, showLaunchError } from './lib/launch'
import { captureInstallPrompt } from './lib/installPrompt'

prepareLaunch()

if (Capacitor.isNativePlatform()) {
  void import('@capacitor/status-bar').then(({ StatusBar, Style }) => {
    return Promise.all([
      StatusBar.setBackgroundColor({ color: '#0f0a1e' }),
      StatusBar.setStyle({ style: Style.Dark }),
    ])
  }).catch(error => {
    console.warn('Unable to configure status bar', error)
  })
}

if (!Capacitor.isNativePlatform()) {
  captureInstallPrompt()
  void import('virtual:pwa-register').then(({ registerSW }) => {
    const updateSW = registerSW({
      // A new version reloads the page: wait until the players are back at Home.
      onNeedRefresh() {
        void import('./store/gameStore').then(({ useGameStore }) => {
          const applyAtHome = () => {
            if (useGameStore.getState().screen !== 'home') return false
            void updateSW(true)
            return true
          }
          if (applyAtHome()) return
          const unsubscribe = useGameStore.subscribe(() => {
            if (applyAtHome()) unsubscribe()
          })
        })
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          setInterval(() => { void registration.update().catch(() => {}) }, 60 * 1000)
        }
      },
    })
  }).catch(error => {
    console.warn('Unable to register service worker', error)
  })
}

// Keep the shell/native handoff available while React and the game load.
void Promise.all([
  import('react'),
  import('react-dom/client'),
  import('./App'),
  import('./components/AppReady'),
  import('./store/gamePersistence'),
  import('./store/achievementTracking'),
  import('./index.css'),
]).then(([{ StrictMode, createElement }, { createRoot }, { default: App }, { default: AppReady }, { startGamePersistence }, { startAchievementTracking }]) => {
  startGamePersistence()
  startAchievementTracking()

  createRoot(document.getElementById('root')!, {
    onUncaughtError: showLaunchError,
  }).render(
    createElement(StrictMode, null, createElement(App), createElement(AppReady)),
  )
}).catch(showLaunchError)
