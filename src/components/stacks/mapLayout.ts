/**
 * Where everything sits on the mission-control map. Pure: no React, no DOM,
 * so tests import it. World coordinates; the map scales and pans the world.
 */
import {
  councilParts,
  itemKey,
  itemsOn,
  type StackCouncilMember,
  type StackItem,
} from '@/lib/stacks'
import type { ItemKey, ItemKind, Stack, StacksDoc } from '@/types/stack'

export const WORLD = { width: 1400, height: 900 }
export const CORE = { x: 700, y: 450 }
export const ORBIT = { rx: 420, ry: 260 }
export const ITEM_RADIUS = 118
export const RING_GAP = 56
export const UNSORTED_RADIUS = 150
/** Items shown around one hub before "+N more". */
export const MAX_ITEMS_PER_HUB = 20
export const MAX_UNSORTED_SHOWN = 14

export interface HubNode {
  id: string
  stack: Stack
  x: number
  y: number
  /** Degrees on the ellipse. */
  angle: number
  size: number
}

export interface ItemNode {
  /** Unique per node: an item on two stacks has two nodes. */
  id: string
  key: ItemKey
  kind: ItemKind
  name: string
  stack: string | null
  x: number
  y: number
  labelSide: 'left' | 'right'
}

export interface MoreNode {
  id: string
  stack: string | null
  count: number
  x: number
  y: number
  labelSide: 'left' | 'right'
}

export interface CouncilArc {
  id: string
  key: ItemKey
  name: string
  memberCount: number
  /** Stack the work starts on, and the stack it hands off to. */
  from: string
  to: string
  /** Stack ids per stage, in stage order. */
  stages: { order: number; stacks: string[] }[]
  x: number
  y: number
  /** Arc from `from`'s hub through the council to `to`'s hub. */
  path: string
  labelX: number
  labelY: number
}

export interface MapLayout {
  hubs: HubNode[]
  items: ItemNode[]
  more: MoreNode[]
  councils: CouncilArc[]
  unsorted: ItemNode[]
  /** The faint dashed orbit. */
  orbit: string
  total: number
}

const rad = (degrees: number) => (degrees * Math.PI) / 180

export function pointOnOrbit(angle: number) {
  return {
    x: CORE.x + ORBIT.rx * Math.cos(rad(angle)),
    y: CORE.y + ORBIT.ry * Math.sin(rad(angle)),
  }
}

/** 200, 340 and 90 degrees for up to three stacks; evenly spread after. */
export function hubAngles(count: number): number[] {
  if (count <= 3) return [200, 340, 90].slice(0, count)
  return Array.from(
    { length: count },
    (_, index) => (200 + (360 / count) * index) % 360,
  )
}

/** The shorter way round from angle a to angle b, as a signed sweep. */
function sweep(a: number, b: number) {
  let delta = (((b - a) % 360) + 360) % 360
  if (delta > 180) delta -= 360
  return delta
}

/** An elliptical arc along the orbit, as path data with sampled points. */
export function orbitArc(from: number, to: number): string {
  const delta = sweep(from, to)
  const steps = Math.max(4, Math.ceil(Math.abs(delta) / 4))
  const points: string[] = []
  for (let step = 0; step <= steps; step++) {
    const { x, y } = pointOnOrbit(from + (delta * step) / steps)
    points.push(`${step === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return points.join(' ')
}

/** Positions on rings around a center, facing `direction` (radians). */
export function fanPositions(
  count: number,
  center: { x: number; y: number },
  direction: number,
  radius = ITEM_RADIUS,
  spread = rad(170),
): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  let ring = 0
  while (out.length < count) {
    const r = radius + ring * RING_GAP
    const capacity = Math.max(1, Math.floor((spread * r) / 46))
    const here = Math.min(capacity, count - out.length)
    for (let index = 0; index < here; index++) {
      const offset = here === 1 ? 0 : (index / (here - 1) - 0.5) * spread
      const angle = direction + offset
      out.push({
        x: center.x + r * Math.cos(angle),
        y: center.y + r * Math.sin(angle),
      })
    }
    ring++
  }
  return out
}

type Council = StackItem & { members: readonly StackCouncilMember[] }

export function computeLayout(
  doc: StacksDoc,
  items: readonly (StackItem & { name?: string })[],
): MapLayout {
  const size = doc.stacks.length > 6 ? 140 : 180
  const angles = hubAngles(doc.stacks.length)
  const hubs: HubNode[] = doc.stacks.map((stack, index) => ({
    id: stack.id,
    stack,
    angle: angles[index],
    size,
    ...pointOnOrbit(angles[index]),
  }))
  const hubById = new Map(hubs.map((hub) => [hub.id, hub]))

  // Councils split across stacks sit on the orbit; everything else orbits
  // its hub.
  const shared = new Map<string, ReturnType<typeof councilParts>>()
  for (const item of items)
    if (item.kind === 'council' && Array.isArray(item.members)) {
      const parts = councilParts(doc, item as Council)
      if (parts.split) shared.set(item.id, parts)
    }

  const nodes: ItemNode[] = []
  const more: MoreNode[] = []
  for (const hub of hubs) {
    const on = itemsOn(doc, hub.id, items).filter(
      (item) => !(item.kind === 'council' && shared.has(item.id)),
    )
    const shown =
      on.length > MAX_ITEMS_PER_HUB ? on.slice(0, MAX_ITEMS_PER_HUB - 1) : on
    const direction = Math.atan2(hub.y - CORE.y, hub.x - CORE.x)
    const positions = fanPositions(
      shown.length + (shown.length < on.length ? 1 : 0),
      hub,
      direction,
      ITEM_RADIUS + (size - 180) / 4,
    )
    shown.forEach((item, index) => {
      const { x, y } = positions[index]
      nodes.push({
        id: `${hub.id}|${itemKey(item.kind, item.id)}`,
        key: itemKey(item.kind, item.id),
        kind: item.kind,
        name: item.id,
        stack: hub.id,
        x,
        y,
        labelSide: x >= hub.x ? 'right' : 'left',
      })
    })
    if (shown.length < on.length) {
      const { x, y } = positions[shown.length]
      more.push({
        id: `${hub.id}|more`,
        stack: hub.id,
        count: on.length - shown.length,
        x,
        y,
        labelSide: x >= hub.x ? 'right' : 'left',
      })
    }
  }

  // Shared councils, spaced along the arc when several share a pair.
  const councils: CouncilArc[] = []
  const pairCount = new Map<string, number>()
  for (const item of items) {
    const parts = shared.get(item.id)
    if (!parts || item.kind !== 'council') continue
    const order = parts.stages.flatMap(({ stacks }) => stacks)
    const from = order[0]
    const to = order.find((id) => id !== from) ?? from
    const a = hubById.get(from)
    const b = hubById.get(to)
    if (!a || !b) continue
    const pair = `${from}>${to}`
    const seen = pairCount.get(pair) ?? 0
    pairCount.set(pair, seen + 1)
    const t = [0.5, 0.35, 0.65, 0.25, 0.75][seen % 5]
    const angle = a.angle + sweep(a.angle, b.angle) * t
    const point = pointOnOrbit(angle)
    const outward = Math.atan2(point.y - CORE.y, point.x - CORE.x)
    councils.push({
      id: `council|${item.id}`,
      key: itemKey('council', item.id),
      name: item.id,
      memberCount: (item as Council).members.length,
      from,
      to,
      stages: parts.stages.map(({ order: stage, stacks }) => ({
        order: stage,
        stacks,
      })),
      ...point,
      path: orbitArc(a.angle, b.angle),
      labelX: point.x + Math.cos(outward) * 44,
      labelY: point.y + Math.sin(outward) * 44,
    })
  }

  const loose = itemsOn(doc, null, items)
  const looseShown =
    loose.length > MAX_UNSORTED_SHOWN
      ? loose.slice(0, MAX_UNSORTED_SHOWN - 1)
      : loose
  const slots = looseShown.length + (looseShown.length < loose.length ? 1 : 0)
  const unsorted: ItemNode[] = looseShown.map((item, index) => {
    // Start up and to the right, so nothing sits under the caption on top.
    const angle = rad(-60 + (360 / Math.max(slots, 1)) * index)
    const x = CORE.x + UNSORTED_RADIUS * Math.cos(angle)
    const y = CORE.y + UNSORTED_RADIUS * Math.sin(angle)
    return {
      id: `unsorted|${itemKey(item.kind, item.id)}`,
      key: itemKey(item.kind, item.id),
      kind: item.kind,
      name: item.id,
      stack: null,
      x,
      y,
      labelSide: x >= CORE.x ? 'right' : 'left',
    }
  })
  if (looseShown.length < loose.length) {
    const angle = rad(-60 + (360 / slots) * looseShown.length)
    const x = CORE.x + UNSORTED_RADIUS * Math.cos(angle)
    more.push({
      id: 'unsorted|more',
      stack: null,
      count: loose.length - looseShown.length,
      x,
      y: CORE.y + UNSORTED_RADIUS * Math.sin(angle),
      labelSide: x >= CORE.x ? 'right' : 'left',
    })
  }

  return {
    hubs,
    items: nodes,
    more,
    councils,
    unsorted,
    orbit: orbitArc(0, 179.9) + ' ' + orbitArc(180, 359.9).replace('M', 'L'),
    total: items.length,
  }
}

/** The box around every node, for "fit". */
export function layoutBounds(layout: MapLayout, margin = 90) {
  const xs: number[] = [CORE.x]
  const ys: number[] = [CORE.y]
  for (const hub of layout.hubs) {
    xs.push(hub.x - hub.size / 2, hub.x + hub.size / 2)
    ys.push(hub.y - hub.size / 2, hub.y + hub.size / 2 + 30)
  }
  for (const node of [...layout.items, ...layout.unsorted, ...layout.more]) {
    // Leave room for the label on its side.
    xs.push(node.labelSide === 'right' ? node.x + 150 : node.x - 150)
    xs.push(node.x)
    ys.push(node.y - 20, node.y + 20)
  }
  for (const council of layout.councils) {
    xs.push(council.labelX - 120, council.labelX + 120)
    ys.push(council.labelY - 20, council.labelY + 30)
  }
  const left = Math.min(...xs) - margin
  const top = Math.min(...ys) - margin
  return {
    left,
    top,
    width: Math.max(...xs) + margin - left,
    height: Math.max(...ys) + margin - top,
  }
}

/** Straight path from a to b, for spokes and particles. */
export function line(
  a: { x: number; y: number },
  b: { x: number; y: number },
): string {
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}
