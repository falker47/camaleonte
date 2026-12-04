import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PROMOTIONAL_ASSETS, PWA_ONLY_ASSETS, PWA_ONLY_DIRECTORIES, pruneAndroidAssets } from '../scripts/prune-android-assets.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'camaleonte-assets-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('excludes marketing images and PWA install files, keeps game resources, and is idempotent', t => {
  const dir = fixture(t)
  writeFileSync(join(dir, 'index.html'), '<html></html>')
  writeFileSync(join(dir, 'favicon.png'), 'favicon')
  mkdirSync(join(dir, 'assets'))
  writeFileSync(join(dir, 'assets', 'index.js'), 'console.log("game")')
  mkdirSync(join(dir, 'icons'))
  writeFileSync(join(dir, 'icons', 'icon-192.png'), 'icon')
  writeFileSync(join(dir, 'workbox-8c29f6e4.js'), 'workbox')
  for (const name of [...PROMOTIONAL_ASSETS, ...PWA_ONLY_ASSETS]) writeFileSync(join(dir, name), name)

  const removed = pruneAndroidAssets(dir)
  const expected = [...PROMOTIONAL_ASSETS, ...PWA_ONLY_ASSETS, ...PWA_ONLY_DIRECTORIES, 'workbox-8c29f6e4.js']
  assert.deepEqual(new Set(removed.map(item => item.name)), new Set(expected))
  assert.equal(removed.length, expected.length)
  assert.ok(removed.every(item => item.bytes > 0))
  for (const name of expected) assert.equal(existsSync(join(dir, name)), false)
  assert.equal(existsSync(join(dir, 'index.html')), true)
  assert.equal(existsSync(join(dir, 'favicon.png')), true)
  assert.equal(existsSync(join(dir, 'assets', 'index.js')), true)
  assert.deepEqual(pruneAndroidAssets(dir), [])
})

test('fails safely when Capacitor sync has not generated index.html', t => {
  const dir = fixture(t)
  writeFileSync(join(dir, PROMOTIONAL_ASSETS[0]), 'keep me')
  assert.throws(() => pruneAndroidAssets(dir), /run cap sync first/)
  assert.equal(existsSync(join(dir, PROMOTIONAL_ASSETS[0])), true)
})

test('refuses to delete unexpected directories', t => {
  const dir = fixture(t)
  writeFileSync(join(dir, 'index.html'), '<html></html>')
  mkdirSync(join(dir, PROMOTIONAL_ASSETS[0]))
  assert.throws(() => pruneAndroidAssets(dir), /Refusing to delete non-file asset/)
  assert.equal(existsSync(join(dir, PROMOTIONAL_ASSETS[0])), true)
})
