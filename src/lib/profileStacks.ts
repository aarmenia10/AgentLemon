/**
 * Public stacks on a profile (README section 4, 2026-12-12). A public stack is
 * a published snapshot: its name, color and app, and the keys of the PUBLIC
 * items it holds (your own items that are already public, plus items you
 * pinned from others). Private items never appear, and the stacks document
 * itself stays owner-only. A stack is public when it is listed in
 * `profile_stacks/{uid}`; no field was added to any existing record.
 */
import { parseKey, SAVED_KEY_MAX, type SavedKey } from './profileSaves'
import type { StackPinsDoc } from './stackPins'
import type { StackApp, StackColor, StacksDoc } from '../types/stack'

export const PUBLIC_STACKS_MAX = 12
export const PUBLIC_STACK_ITEMS_MAX = 100

export interface PublicStack {
  id: string
  name: string
  app: StackApp
  color: StackColor
  items: SavedKey[]
}

const APPS: StackApp[] = [
  'claude',
  'chatgpt',
  'gemini',
  'cursor',
  'codex',
  'copilot',
  'other',
]
const COLORS: StackColor[] = [
  'teal',
  'orange',
  'pink',
  'green',
  'purple',
  'ink',
]

/** Anything odd in a stored document is dropped. */
export function parsePublicStacks(
  data: Record<string, unknown> | undefined,
): PublicStack[] {
  if (!data || !Array.isArray(data.stacks)) return []
  const out: PublicStack[] = []
  for (const raw of data.stacks.slice(0, PUBLIC_STACKS_MAX)) {
    const s = raw as Record<string, unknown> | null
    if (
      !s ||
      typeof s.id !== 'string' ||
      typeof s.name !== 'string' ||
      s.name.length === 0 ||
      s.name.length > 40 ||
      !APPS.includes(s.app as StackApp) ||
      !COLORS.includes(s.color as StackColor) ||
      !Array.isArray(s.items)
    )
      continue
    out.push({
      id: s.id.slice(0, 60),
      name: s.name,
      app: s.app as StackApp,
      color: s.color as StackColor,
      items: s.items
        .filter(
          (key): key is SavedKey =>
            typeof key === 'string' &&
            key.length <= SAVED_KEY_MAX &&
            parseKey(key) !== null,
        )
        .slice(0, PUBLIC_STACK_ITEMS_MAX),
    })
  }
  return out
}

/**
 * The snapshot of one stack. `publicKeys` holds every public item's key
 * (`skill:<id>`), so an own item is included only when it is public.
 */
export function buildPublicStack(
  doc: StacksDoc,
  stackId: string,
  pins: StackPinsDoc | null,
  publicKeys: ReadonlySet<string>,
): PublicStack | null {
  const stack = doc.stacks.find((entry) => entry.id === stackId)
  if (!stack) return null
  const keys = new Set<string>()
  for (const [key, placement] of Object.entries(doc.placements))
    if (placement.stacks.includes(stackId) && publicKeys.has(key)) keys.add(key)
  for (const [key, pin] of Object.entries(pins?.pins ?? {}))
    if (pin.stacks.includes(stackId)) keys.add(key)
  return {
    id: stack.id,
    name: stack.name,
    app: stack.app,
    color: stack.color,
    items: [...keys].sort().slice(0, PUBLIC_STACK_ITEMS_MAX) as SavedKey[],
  }
}

export const sameStack = (a: PublicStack, b: PublicStack) =>
  JSON.stringify(a) === JSON.stringify(b)
