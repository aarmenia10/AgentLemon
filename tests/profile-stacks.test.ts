import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildPublicStack,
  parsePublicStacks,
  sameStack,
} from '../src/lib/profileStacks'
import { addPin, emptyPins } from '../src/lib/stackPins'
import { createStarterDoc } from '../src/lib/stacks'

const T = '2026-12-12T00:00:00.000Z'
const doc = () => {
  const base = createStarterDoc([], T)
  return {
    ...base,
    placements: {
      'skill:mine-public': {
        stacks: ['claude'],
        placed_by: 'user',
        updated_at: T,
      },
      'skill:mine-private': {
        stacks: ['claude'],
        placed_by: 'user',
        updated_at: T,
      },
      'agent:other': { stacks: ['chatgpt'], placed_by: 'user', updated_at: T },
    },
  } as ReturnType<typeof createStarterDoc>
}
const publicKeys = new Set(['skill:mine-public', 'agent:other'])

test('a public stack holds only public items and pins, never private ones', () => {
  const pins = addPin(
    emptyPins(new Date(T)),
    { kind: 'skill', id: 'theirs', version: '1.0.0', name: 'T', author: 'A' },
    'claude',
    new Date(T),
  )
  const stack = buildPublicStack(doc(), 'claude', pins, publicKeys)!
  assert.deepEqual(stack.items, ['skill:mine-public', 'skill:theirs'])
  assert.equal(stack.name, 'Claude')
  assert.equal(buildPublicStack(doc(), 'missing', pins, publicKeys), null)
})

test('the snapshot changes when the stack changes', () => {
  const a = buildPublicStack(doc(), 'claude', null, publicKeys)!
  const b = buildPublicStack(doc(), 'claude', null, new Set())!
  assert.equal(sameStack(a, a), true)
  assert.equal(sameStack(a, b), false)
})

test('a stored document is read leniently: bad stacks and keys drop out', () => {
  const good = { id: 'c', name: 'Claude', app: 'claude', color: 'teal' }
  const parsed = parsePublicStacks({
    stacks: [
      { ...good, items: ['skill:x', 'nonsense', 5] },
      { ...good, name: '', items: [] },
      { ...good, app: 'nope', items: [] },
      null,
    ],
  })
  assert.equal(parsed.length, 1)
  assert.deepEqual(parsed[0].items, ['skill:x'])
  assert.deepEqual(parsePublicStacks(undefined), [])
})
