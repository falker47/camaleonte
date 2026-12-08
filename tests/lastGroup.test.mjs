import test from 'node:test'
import assert from 'node:assert/strict'

import {
  parseLastGroup,
  serializeLastGroup,
} from '../.test-build/store/gameSnapshot.js'
import { getAgeBand } from '../.test-build/utils/pickWordPair.js'

const config = {
  camaleonteCount: 1,
  talpaCount: 1,
  duration: 1,
  specialRoles: { buffone: true, oracolo: false },
}

test('last group survives a serialize/parse round trip', () => {
  const group = { names: ['Anna', 'Bruno', 'Carla', 'Dario'], config }
  assert.deepEqual(parseLastGroup(serializeLastGroup(group)), group)
})

test('the age band is remembered with the group and must be 6, 10 or 14', () => {
  const group = { names: ['Anna', 'Bruno', 'Carla'], config: { ...config, ageBand: 6 } }
  assert.equal(parseLastGroup(serializeLastGroup(group))?.config.ageBand, 6)

  const legacy = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config })
  assert.equal(parseLastGroup(legacy)?.config.ageBand, undefined)

  for (const broken of [8, '10', null]) {
    const raw = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config: { ...config, ageBand: broken } })
    assert.equal(parseLastGroup(raw), null, String(broken))
  }
})

test('an old group with Family mode still reads, as 10+', () => {
  const raw = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config: { ...config, familyMode: true } })
  const group = parseLastGroup(raw)
  assert.ok(group)
  assert.equal(getAgeBand(group.config), 10)

  const broken = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config: { ...config, familyMode: 'sì' } })
  assert.equal(parseLastGroup(broken), null)
})

test('the excluded categories are remembered with the group and must be a list of names', () => {
  const group = { names: ['Anna', 'Bruno', 'Carla'], config: { ...config, excludedCategories: ['Concetti'] } }
  assert.deepEqual(parseLastGroup(serializeLastGroup(group))?.config.excludedCategories, ['Concetti'])

  const allOn = { names: ['Anna', 'Bruno', 'Carla'], config: { ...config, excludedCategories: [] } }
  assert.deepEqual(parseLastGroup(serializeLastGroup(allOn))?.config.excludedCategories, [])

  const legacy = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config })
  assert.equal(parseLastGroup(legacy)?.config.excludedCategories, undefined)

  const broken = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config: { ...config, excludedCategories: 'Concetti' } })
  assert.equal(parseLastGroup(broken), null)
})

test('last group parsing cleans names: trims, drops empty and duplicate names', () => {
  const raw = JSON.stringify({
    version: 1,
    names: ['  Anna ', '', 'Bruno', 'anna', 'Carla'],
    config,
  })
  assert.deepEqual(parseLastGroup(raw)?.names, ['Anna', 'Bruno', 'Carla'])
})

test('last group parsing rejects missing, corrupted or foreign data', () => {
  assert.equal(parseLastGroup(null), null)
  assert.equal(parseLastGroup('{not json'), null)
  assert.equal(parseLastGroup(JSON.stringify({ version: 2, names: ['A', 'B', 'C'], config })), null)
  assert.equal(parseLastGroup(JSON.stringify({ version: 1, names: 'Anna', config })), null)
  assert.equal(parseLastGroup(JSON.stringify({ version: 1, names: ['Anna', 7], config })), null)
  assert.equal(parseLastGroup(JSON.stringify({ version: 1, names: ['A', 'B', 'C'], config: { ...config, duration: 9 } })), null)
})

test('the category hint is remembered with the group and must be true or false', () => {
  const group = { names: ['Anna', 'Bruno', 'Carla'], config: { ...config, categoryHint: true } }
  assert.equal(parseLastGroup(serializeLastGroup(group))?.config.categoryHint, true)

  const legacy = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config })
  assert.equal(parseLastGroup(legacy)?.config.categoryHint, undefined)

  const raw = JSON.stringify({ version: 1, names: ['Anna', 'Bruno', 'Carla'], config: { ...config, categoryHint: 'sì' } })
  assert.equal(parseLastGroup(raw), null)
})
