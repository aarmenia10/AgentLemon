/**
 * Copy a public stack into your own stacks (README section 4, 2026-12-12). The
 * copy is a new stack of your own: you can rename, recolor, move and delete it
 * like any other. Its items are pinned links to the public originals at their
 * current version, credited to their authors, so nothing is duplicated and
 * nothing private is involved. Councils cannot be pinned yet and are skipped.
 */
import type { PublicStack } from './profileStacks'
import { STACK_NAME_MAX } from './stacks'
import type { PinKind } from './stackPins'

export interface CatalogEntry {
  version: string
  name: string
  author: string
}

export interface CopyPlan {
  name: string
  items: {
    kind: PinKind
    id: string
    version: string
    name: string
    author: string
  }[]
  skippedCouncils: number
  /** Items that are no longer public. */
  unavailable: number
}

export function planStackCopy(
  stack: PublicStack,
  catalog: ReadonlyMap<string, CatalogEntry>,
): CopyPlan {
  const suffix = ' (copy)'
  const items: CopyPlan['items'] = []
  let skippedCouncils = 0
  let unavailable = 0
  for (const key of stack.items) {
    const [kind, ...rest] = key.split(':')
    const id = rest.join(':')
    if (kind === 'council') {
      skippedCouncils += 1
      continue
    }
    const found = catalog.get(key)
    if (!found || (kind !== 'agent' && kind !== 'skill')) {
      unavailable += 1
      continue
    }
    items.push({ kind, id, ...found })
  }
  return {
    name: stack.name.slice(0, STACK_NAME_MAX - suffix.length) + suffix,
    items,
    skippedCouncils,
    unavailable,
  }
}
