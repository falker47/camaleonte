import test from 'node:test'
import assert from 'node:assert/strict'

import { getInitialSetup } from '../.test-build/utils/setupDefaults.js'

const FOUR = ['Anna', 'Bruno', 'Carla', 'Dario']
const SEVEN = [...FOUR, 'Elena', 'Franco', 'Giulia']
const config = (extra = {}) => ({ camaleonteCount: 1, talpaCount: 0, duration: 2, ...extra })

test('a saved group of 3-4 with the old suggestion (only the Talpa) takes the new one', () => {
  assert.equal(getInitialSetup(FOUR, config({ camaleonteCount: 0, talpaCount: 1 })).rolesManualOverride, false)
  assert.equal(getInitialSetup(FOUR.slice(0, 3), config({ camaleonteCount: 0, talpaCount: 1 })).rolesManualOverride, false)
})

test('other choices that differ from the suggestion stay manual', () => {
  assert.equal(getInitialSetup(FOUR, config({ camaleonteCount: 1, talpaCount: 1 })).rolesManualOverride, true)
  assert.equal(getInitialSetup([...FOUR, 'Elena', 'Franco'], config({ camaleonteCount: 0, talpaCount: 1 })).rolesManualOverride, true)
  assert.equal(getInitialSetup(FOUR, config()).rolesManualOverride, false)
})

test('the Aiuto al Camaleonte follows the suggestion until the group touches it', () => {
  // No group yet: the suggestion for a small group.
  assert.deepEqual(pickHint(getInitialSetup([], config())), { categoryHint: true, categoryHintManualOverride: false })
  // Saved before the choice existed, or never touched.
  assert.deepEqual(pickHint(getInitialSetup(FOUR, config())), { categoryHint: true, categoryHintManualOverride: false })
  assert.deepEqual(pickHint(getInitialSetup(SEVEN, config())), { categoryHint: false, categoryHintManualOverride: false })
  // A saved choice that differs from the suggestion is kept as manual.
  assert.deepEqual(pickHint(getInitialSetup(FOUR, config({ categoryHint: false }))), { categoryHint: false, categoryHintManualOverride: true })
  assert.deepEqual(pickHint(getInitialSetup(SEVEN, config({ categoryHint: true }))), { categoryHint: true, categoryHintManualOverride: true })
  assert.deepEqual(pickHint(getInitialSetup(SEVEN, config({ categoryHint: false }))), { categoryHint: false, categoryHintManualOverride: false })
})

function pickHint({ categoryHint, categoryHintManualOverride }) {
  return { categoryHint, categoryHintManualOverride }
}
