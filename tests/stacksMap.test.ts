import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeLayout,
  CORE,
  hubAngles,
  layoutBounds,
  MAX_ITEMS_PER_HUB,
  pointOnOrbit,
} from '../src/components/stacks/mapLayout'
import {
  addStack,
  createStarterDoc,
  setCouncilSplit,
  type StackItem,
} from '../src/lib/stacks'

const at = '2026-12-05T12:00:00.000Z'

function skills(count: number, origin = 'claude'): StackItem[] {
  return Array.from({ length: count }, (_, index) => ({
    kind: 'skill' as const,
    id: `skill-${index}`,
    version: '1.0.0',
    origin_app: origin,
  }))
}

test('hubs start at 200, 340 and 90 degrees, then spread evenly', () => {
  assert.deepEqual(hubAngles(2), [200, 340])
  assert.deepEqual(hubAngles(3), [200, 340, 90])
  assert.deepEqual(hubAngles(4), [200, 290, 20, 110])
  const left = pointOnOrbit(200)
  assert.ok(left.x < CORE.x && left.y < CORE.y)
})

test('items orbit the outer side of their hub, never toward the core', () => {
  const doc = createStarterDoc(skills(6), at)
  const layout = computeLayout(doc, skills(6))
  const hub = layout.hubs.find(({ id }) => id === 'claude')!
  const items = layout.items.filter(({ stack }) => stack === 'claude')
  assert.equal(items.length, 6)
  const toHub = Math.hypot(hub.x - CORE.x, hub.y - CORE.y)
  for (const item of items)
    assert.ok(Math.hypot(item.x - CORE.x, item.y - CORE.y) > toHub - 1)
})

test('above 20 items on one stack the extras collapse into "+N more"', () => {
  const list = skills(26)
  const layout = computeLayout(createStarterDoc(list, at), list)
  const shown = layout.items.filter(({ stack }) => stack === 'claude')
  assert.equal(shown.length, MAX_ITEMS_PER_HUB - 1)
  assert.deepEqual(
    layout.more.map(({ stack, count }) => [stack, count]),
    [['claude', 26 - (MAX_ITEMS_PER_HUB - 1)]],
  )
})

test('unsorted items ring the core; above six stacks hubs shrink', () => {
  const list = skills(3, 'other')
  let doc = createStarterDoc(list, at)
  assert.equal(computeLayout(doc, list).unsorted.length, 3)
  for (const app of ['gemini', 'cursor', 'codex', 'copilot', 'other'] as const)
    doc = addStack(
      doc,
      { name: app, app, color: 'ink', capabilities: [] },
      { mode: 'empty' },
      [],
      at,
    ).doc
  const layout = computeLayout(doc, list)
  assert.equal(layout.hubs.length, 7)
  assert.ok(layout.hubs.every(({ size }) => size === 140))
  const box = layoutBounds(layout)
  assert.ok(box.width > 0 && box.height > 0)
})

test('a split council sits on the orbit between its two stacks', () => {
  const council: StackItem = {
    kind: 'council',
    id: 'research-desk',
    version: '1.0.0',
    origin_app: 'claude',
    members: [
      {
        ref: { kind: 'agent', id: 'source-check', version: '1.0.0' },
        role: 'check',
        order: 1,
      },
      {
        ref: { kind: 'agent', id: 'writer', version: '1.0.0' },
        role: 'write',
        order: 2,
      },
    ],
  }
  let doc = createStarterDoc([council], at)
  doc = setCouncilSplit(
    doc,
    'research-desk',
    { 'agent:source-check': 'claude', 'agent:writer': 'chatgpt' },
    at,
  )
  const layout = computeLayout(doc, [council])
  assert.equal(layout.items.length, 0)
  const [arc] = layout.councils
  assert.equal(arc.from, 'claude')
  assert.equal(arc.to, 'chatgpt')
  assert.equal(arc.memberCount, 2)
  assert.ok(arc.path.startsWith('M'))
  // Between 200 and 340 degrees the short way is across the top.
  assert.ok(arc.y < CORE.y)
})
