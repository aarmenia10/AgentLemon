import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addSaved,
  DEFAULT_SAVES,
  parseKey,
  parseSaves,
  removeSaved,
  SAVED_MAX,
} from '../src/lib/profileSaves'

test('keys are kind:id for the three public kinds only', () => {
  assert.deepEqual(parseKey('agent:a-1'), { kind: 'agent', id: 'a-1' })
  assert.equal(parseKey('stack:x'), null)
  assert.equal(parseKey('agent:'), null)
  assert.equal(parseKey(`skill:${'x'.repeat(200)}`), null)
})

test('adding puts the newest first, ignores repeats and stops at the cap', () => {
  let saves = addSaved(DEFAULT_SAVES, 'agent:one')
  saves = addSaved(saves, 'skill:two')
  assert.deepEqual(saves.items, ['skill:two', 'agent:one'])
  assert.equal(addSaved(saves, 'agent:one'), saves)
  assert.deepEqual(removeSaved(saves, 'skill:two').items, ['agent:one'])
  const full = {
    ...DEFAULT_SAVES,
    items: Array.from({ length: SAVED_MAX }, (_, i) => `agent:a${i}` as const),
  }
  assert.throws(() => addSaved(full, 'agent:more'), /holds 100 items/)
})

test('stored data that is odd reads as the private default', () => {
  assert.deepEqual(parseSaves(undefined), DEFAULT_SAVES)
  const saves = parseSaves({
    items: ['agent:a', 'agent:a', 'nope', 5],
    visibility: 'everyone',
  })
  assert.deepEqual(saves, { items: ['agent:a'], visibility: 'private' })
})
