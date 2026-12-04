// Renders the Play Games achievement icons (docs/play-games/achievements.html)
// to 512x512 PNGs in docs/play-games/icons/, with headless Chrome.
// Usage: node scripts/render-achievement-icons.mjs [path to chrome.exe]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const page = join(root, 'docs', 'play-games', 'achievements.html')
const outDir = join(root, 'docs', 'play-games', 'icons')

const chrome = [
  process.argv[2],
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(candidate => candidate && existsSync(candidate))
if (!chrome) throw new Error('Chrome not found: pass its path as the first argument.')

const keys = [...readFileSync(page, 'utf8').matchAll(/\{ key: '(\w+)'/g)].map(match => match[1])
mkdirSync(outDir, { recursive: true })

keys.forEach((key, index) => {
  const file = join(outDir, `${String(index + 1).padStart(2, '0')}-${key}.png`)
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--force-device-scale-factor=1',
    '--window-size=512,512',
    '--virtual-time-budget=5000',
    `--screenshot=${file}`,
    `${pathToFileURL(page).href}?only=${key}`,
  ], { stdio: 'ignore' })
  console.log(file)
})
