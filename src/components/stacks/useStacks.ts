/**
 * The Stacks page's data: the user's own items, the stacks doc, and the
 * activity log, plus every change as an optimistic write (ST-3).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addStack as addStackTo,
  copyItem,
  createStarterDoc,
  deleteStack as deleteStackFrom,
  MAX_PLACEMENTS,
  moveItem,
  parseItemKey,
  removeFromStack,
  setCouncilSplit,
  stackName,
  updateStack as updateStackIn,
  type StackCouncilMember,
  type StackItem,
  type StackStart,
} from '@/lib/stacks'
import { extractItemText } from '@/lib/portability'
import {
  optimisticChange,
  stackStore,
  type StackChange,
  type StackStore,
} from '@/services/stackStore'
import type {
  ActivityEvent,
  ItemKey,
  Stack,
  StackActivityDoc,
  StacksDoc,
} from '@/types/stack'

export interface LoadedItem extends StackItem {
  name: string
  text: string
  tags: readonly string[]
}

export type CouncilItem = LoadedItem & {
  members: readonly StackCouncilMember[]
}

export function isCouncil(item: LoadedItem): item is CouncilItem {
  return item.kind === 'council' && Array.isArray(item.members)
}

export interface RecentMove {
  key: ItemKey
  from: string | null
  to: string | null
  copy: boolean
  at: string
}

/** Every item the user owns, at most MAX_PLACEMENTS of them. */
export async function loadOwnItems(): Promise<LoadedItem[]> {
  const [{ listMyAgents }, { listMySkills }, { councilStore }] =
    await Promise.all([
      import('@/services/agents'),
      import('@/services/skills'),
      import('@/services/councilStore'),
    ])
  const items: LoadedItem[] = []
  const full = () => items.length >= MAX_PLACEMENTS

  let after: string | undefined
  do {
    const page = await listMyAgents(50, after)
    for (const record of page.items)
      items.push({
        kind: 'agent',
        id: record.id,
        version: record.version,
        name: record.name,
        description: record.description,
        tags: record.tags,
        origin_app: record.origin_app ?? null,
        text: extractItemText(record),
      })
    after = page.items.length < 50 ? undefined : (page.cursor ?? undefined)
  } while (after && !full())

  after = undefined
  do {
    const page = await listMySkills(20, after)
    for (const record of page.items)
      items.push({
        kind: 'skill',
        id: record.id,
        version: record.version,
        name: record.name,
        description: record.description,
        tags: record.tags,
        origin_app: record.origin_app ?? null,
        text: extractItemText(record),
      })
    after = page.items.length < 20 ? undefined : (page.cursor ?? undefined)
  } while (after && !full())

  const councils = await councilStore()
  after = undefined
  do {
    const page = await councils.listMine(after)
    for (const record of page.items)
      items.push({
        kind: 'council',
        id: record.id,
        version: record.version,
        name: record.name,
        description: record.description,
        tags: record.tags,
        origin_app: record.origin_app ?? null,
        text: extractItemText(record),
        members: record.members.map(({ ref, role, order }) => ({
          ref: { kind: ref.kind, id: ref.id, version: ref.version },
          role,
          order,
        })),
      })
    after = page.cursor ?? undefined
  } while (after && !full())

  return items.slice(0, MAX_PLACEMENTS)
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

/** A clock that ticks every 30 seconds, for "4 min ago" and the metrics. */
export function useNow(interval = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(timer)
  }, [interval])
  return now
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches,
  )
  useEffect(() => {
    const list = window.matchMedia?.(query)
    if (!list) return
    const update = () => setMatches(list.matches)
    update()
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
  }, [query])
  return matches
}

/** False while the tab is hidden, so the map can hold still. */
export function usePageVisible() {
  const [visible, setVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  )
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return visible
}

export function useStacks() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<LoadedItem[]>([])
  const [doc, setDoc] = useState<StacksDoc | null>(null)
  const [activity, setActivity] = useState<StackActivityDoc | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [recentMoves, setRecentMoves] = useState<RecentMove[]>([])
  const [lastMove, setLastMove] = useState<RecentMove | null>(null)
  const store = useRef<StackStore | null>(null)
  const docRef = useRef<StacksDoc | null>(null)
  docRef.current = doc

  const load = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      store.current ??= await stackStore()
      const [own, saved] = await Promise.all([
        loadOwnItems(),
        store.current.load(),
      ])
      setItems(own)
      setDoc(saved.doc)
      setActivity(saved.activity)
      setStatus('ready')
    } catch (failure) {
      setError(message(failure))
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const say = useCallback((text: string) => {
    // A new string each time, so a repeated move is announced again.
    setAnnouncement('')
    window.setTimeout(() => setAnnouncement(text), 30)
  }, [])

  /** Apply one change. Returns false (and says why) when the write failed. */
  const apply = useCallback(
    async (
      change: StackChange,
      events: Omit<ActivityEvent, 'at'>[] = [],
      done?: string,
    ): Promise<boolean> => {
      const current = docRef.current
      if (!current || !store.current) return false
      setProblem(null)
      try {
        // Check the change locally first so a cap error never flashes.
        change(current)
        await optimisticChange(
          store.current,
          current,
          change,
          (next, log) => {
            docRef.current = next
            setDoc(next)
            if (log) setActivity(log)
          },
          events,
        )
        if (done) say(done)
        return true
      } catch (failure) {
        const text = `Not saved. ${message(failure)}`
        setProblem(text)
        say(text)
        return false
      }
    },
    [say],
  )

  const setup = useCallback(async () => {
    if (!store.current) return
    setProblem(null)
    try {
      const created = await store.current.create(
        createStarterDoc(items, new Date()),
      )
      setDoc(created)
      say('Stacks are set up. Claude and ChatGPT stacks were created.')
    } catch (failure) {
      setProblem(message(failure))
    }
  }, [items, say])

  const nameOf = useCallback((key: ItemKey) => parseItemKey(key)?.id ?? key, [])

  const move = useCallback(
    async (key: ItemKey, from: string | null, to: string, copy = false) => {
      const current = docRef.current
      if (!current) return false
      const target = stackName(current, to)
      const ok = await apply(
        (base) =>
          copy
            ? copyItem(base, key, to, new Date())
            : moveItem(base, key, from, to, new Date()),
        [
          {
            type: 'move',
            stack: to,
            item: key,
            ...(copy && { detail: 'copy' }),
          },
        ],
        copy
          ? `Also kept ${nameOf(key)} on ${target}`
          : `Moved ${nameOf(key)} to ${target}`,
      )
      if (ok) {
        const entry: RecentMove = {
          key,
          from,
          to,
          copy,
          at: new Date().toISOString(),
        }
        setLastMove(entry)
        setRecentMoves((list) => [entry, ...list].slice(0, 10))
      }
      return ok
    },
    [apply, nameOf],
  )

  const remove = useCallback(
    async (key: ItemKey, from: string) => {
      const current = docRef.current
      if (!current) return false
      const ok = await apply(
        (base) => removeFromStack(base, key, from, new Date()),
        [{ type: 'move', item: key }],
        `Took ${nameOf(key)} off ${stackName(current, from)}`,
      )
      if (ok)
        setRecentMoves((list) =>
          [
            { key, from, to: null, copy: false, at: new Date().toISOString() },
            ...list,
          ].slice(0, 10),
        )
      return ok
    },
    [apply, nameOf],
  )

  const saveSplit = useCallback(
    async (councilId: string, members: Record<string, string>) => {
      const current = docRef.current
      if (!current) return false
      const names = [...new Set(Object.values(members))].map((id) =>
        stackName(current, id),
      )
      return apply(
        (base) => setCouncilSplit(base, councilId, members, new Date()),
        [
          {
            type: 'split',
            item: `council:${councilId}`,
            detail: names.join(' and '),
          },
        ],
        `Saved the split for ${councilId}`,
      )
    },
    [apply],
  )

  const addStack = useCallback(
    async (input: Omit<Stack, 'id' | 'last_read_at'>, start: StackStart) => {
      const current = docRef.current
      if (!current) return null
      let created: Stack | null = null
      const ok = await apply(
        (base) => {
          const result = addStackTo(base, input, start, items, new Date())
          created = result.stack
          return result.doc
        },
        [],
        `Added the ${input.name} stack`,
      )
      return ok ? created : null
    },
    [apply, items],
  )

  const updateStack = useCallback(
    (id: string, patch: Partial<Omit<Stack, 'id'>>) =>
      apply((base) => updateStackIn(base, id, patch, new Date())),
    [apply],
  )

  const deleteStack = useCallback(
    async (id: string) => {
      const current = docRef.current
      if (!current) return false
      return apply(
        (base) => deleteStackFrom(base, id, new Date()),
        [],
        `Deleted the ${stackName(current, id)} stack. Its items are in Unsorted or their other stacks.`,
      )
    },
    [apply],
  )

  return {
    status,
    error,
    problem,
    items,
    doc,
    activity,
    announcement,
    recentMoves,
    lastMove,
    reload: load,
    setup,
    apply,
    move,
    remove,
    saveSplit,
    addStack,
    updateStack,
    deleteStack,
    clearProblem: () => setProblem(null),
  }
}

export type StacksState = ReturnType<typeof useStacks>
