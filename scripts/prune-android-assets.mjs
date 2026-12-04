import { existsSync, lstatSync, readdirSync, rmSync, unlinkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Social/marketing previews belong to the web/PWA, but are not used in the
// Android runtime. Prune only the assets copied by Capacitor, never public/dist.
export const PROMOTIONAL_ASSETS = [
  'preview.png',
  'camaleonte-3-2-ratio.png',
  'camaleonte-square.png',
]

// PWA install files: the native app never registers the service worker
// (see main.tsx) and the WebView never reads install icons or host headers.
export const PWA_ONLY_ASSETS = ['sw.js', '_headers']
export const PWA_ONLY_DIRECTORIES = ['icons']
const WORKBOX_RUNTIME = /^workbox-[\w-]+\.js$/

function directoryBytes(path) {
  return readdirSync(path, { withFileTypes: true }).reduce((sum, entry) => {
    const child = join(path, entry.name)
    return sum + (entry.isDirectory() ? directoryBytes(child) : lstatSync(child).size)
  }, 0)
}

export function pruneAndroidAssets(assetsDirectory) {
  if (!existsSync(join(assetsDirectory, 'index.html'))) {
    throw new Error(`Capacitor assets missing from ${assetsDirectory}; run cap sync first.`)
  }

  const workbox = readdirSync(assetsDirectory).filter(name => WORKBOX_RUNTIME.test(name))
  const removed = []
  for (const name of [...PROMOTIONAL_ASSETS, ...PWA_ONLY_ASSETS, ...workbox]) {
    const path = join(assetsDirectory, name)
    if (!existsSync(path)) continue

    const stat = lstatSync(path)
    if (!stat.isFile()) {
      throw new Error(`Refusing to delete non-file asset: ${path}`)
    }

    unlinkSync(path)
    removed.push({ name, bytes: stat.size })
  }
  for (const name of PWA_ONLY_DIRECTORIES) {
    const path = join(assetsDirectory, name)
    if (!existsSync(path)) continue

    if (!lstatSync(path).isDirectory()) {
      throw new Error(`Refusing to delete non-directory asset: ${path}`)
    }

    const bytes = directoryBytes(path)
    rmSync(path, { recursive: true })
    removed.push({ name, bytes })
  }
  return removed
}

const scriptPath = fileURLToPath(import.meta.url)
if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  const assetsDirectory = resolve(dirname(scriptPath), '..', 'android', 'app', 'src', 'main', 'assets', 'public')
  const removed = pruneAndroidAssets(assetsDirectory)
  const totalBytes = removed.reduce((sum, asset) => sum + asset.bytes, 0)
  console.log(`Android packaging: excluded ${removed.length} web-only asset(s) (${totalBytes} bytes before compression)`)
}
