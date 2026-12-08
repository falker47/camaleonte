// React-free on purpose: main.tsx starts it before React loads, because the
// browser sends beforeinstallprompt only once per page load, often before
// the Home screen exists or while the players are in a game.

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setPrompt(prompt: BeforeInstallPromptEvent | null) {
  deferredPrompt = prompt
  listeners.forEach(listener => listener())
}

export function captureInstallPrompt() {
  // Already running as installed PWA
  if (window.matchMedia('(display-mode: standalone)').matches) return
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    setPrompt(e as BeforeInstallPromptEvent)
  })
  window.addEventListener('appinstalled', () => setPrompt(null))
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function canInstallApp(): boolean {
  return deferredPrompt !== null
}

export async function promptInstall() {
  const prompt = deferredPrompt
  if (!prompt) return
  await prompt.prompt()
  const { outcome } = await prompt.userChoice
  if (outcome === 'accepted') setPrompt(null)
}
