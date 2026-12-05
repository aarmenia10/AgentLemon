/**
 * Stacks storage (ST-2). Two owner-only documents per user:
 * `users/{uid}/private/stacks` and `users/{uid}/private/stack_activity`.
 * See docs/STACKS.md section 2.
 *
 * Every change runs in a transaction on the server copy, so a connector save
 * that placed an item a moment ago is never overwritten by a stale page.
 */
import type { Firestore } from 'firebase/firestore'
import {
  deleteDoc,
  doc,
  getDocFromServer,
  runTransaction,
} from 'firebase/firestore'
import {
  appendActivity,
  emptyActivity,
  MAX_ACTIVITY,
  validateStackActivity,
  validateStacksDoc,
} from '../lib/stacks'
import type { ActivityEvent, StackActivityDoc, StacksDoc } from '../types/stack'

export type StackChange = (doc: StacksDoc) => StacksDoc

function checked(doc: StacksDoc): StacksDoc {
  const result = validateStacksDoc(doc)
  if (!result.ok)
    throw new Error(
      `Stacks could not be saved: ${result.issues[0].path} ${result.issues[0].message}`,
    )
  return result.value
}

function readActivity(value: unknown): StackActivityDoc | null {
  if (value === undefined) return null
  const result = validateStackActivity(value)
  // A damaged log is replaced rather than blocking every move.
  if (!result.ok) return null
  // The connector appends without reading, so a stored log can hold up to
  // 400 events; readers and full rewrites keep the newest 300.
  return { ...result.value, events: result.value.events.slice(-MAX_ACTIVITY) }
}

export function createStackStore(db: Firestore, uid: string) {
  const stacksRef = () => doc(db, 'users', uid, 'private', 'stacks')
  const activityRef = () => doc(db, 'users', uid, 'private', 'stack_activity')

  return {
    /** Both documents. Either is null when it does not exist yet. */
    async load(): Promise<{
      doc: StacksDoc | null
      activity: StackActivityDoc | null
    }> {
      const [stacks, activity] = await Promise.all([
        getDocFromServer(stacksRef()),
        getDocFromServer(activityRef()),
      ])
      let parsed: StacksDoc | null = null
      if (stacks.exists()) {
        const result = validateStacksDoc(stacks.data())
        if (!result.ok)
          throw new Error(
            'Your stacks could not be read. Reload the page, or delete them in Settings to start again.',
          )
        parsed = result.value
      }
      return {
        doc: parsed,
        activity: activity.exists() ? readActivity(activity.data()) : null,
      }
    },

    /** Create the document (first run). Fails if one already exists. */
    async create(next: StacksDoc): Promise<StacksDoc> {
      const value = checked(next)
      await runTransaction(db, async (tx) => {
        const current = await tx.get(stacksRef())
        if (current.exists()) throw new Error('Your stacks already exist.')
        tx.set(stacksRef(), value)
      })
      return value
    },

    /**
     * Apply a change to the server copy and, optionally, log events in the
     * same transaction. Returns the saved document.
     */
    async change(
      change: StackChange,
      events: readonly Omit<ActivityEvent, 'at'>[] = [],
      now = () => new Date().toISOString(),
    ): Promise<{ doc: StacksDoc; activity: StackActivityDoc | null }> {
      return runTransaction(db, async (tx) => {
        const [current, log] = await Promise.all([
          tx.get(stacksRef()),
          events.length ? tx.get(activityRef()) : Promise.resolve(null),
        ])
        if (!current.exists())
          throw new Error('Set up stacks before changing them.')
        const base = validateStacksDoc(current.data())
        if (!base.ok) throw new Error('Your stacks could not be read.')
        const next = checked({ ...change(base.value), updated_at: now() })
        tx.set(stacksRef(), next)
        let activity: StackActivityDoc | null = null
        if (events.length) {
          activity = log?.exists() ? readActivity(log.data()) : null
          for (const event of events)
            activity = appendActivity(activity, { ...event, at: now() })
          tx.set(activityRef(), activity!)
        }
        return { doc: next, activity }
      })
    },

    /** Remove every event (Settings, "Clear activity"). */
    async clearActivity(now = new Date()): Promise<StackActivityDoc> {
      const empty = emptyActivity(now)
      await runTransaction(db, async (tx) => {
        tx.set(activityRef(), empty)
      })
      return empty
    },

    /** Delete stacks and their activity (Settings, start again). */
    async deleteAll(): Promise<void> {
      await Promise.all([deleteDoc(stacksRef()), deleteDoc(activityRef())])
    },
  }
}

export type StackStore = ReturnType<typeof createStackStore>

/**
 * Optimistic change: show `change(local)` at once through `show`, write it,
 * then show the server's result. On a write error, show `local` again and
 * rethrow so the caller can say what failed.
 */
export async function optimisticChange(
  store: Pick<StackStore, 'change'>,
  local: StacksDoc,
  change: StackChange,
  show: (doc: StacksDoc, activity?: StackActivityDoc | null) => void,
  events: readonly Omit<ActivityEvent, 'at'>[] = [],
): Promise<StacksDoc> {
  show(change(local))
  try {
    const saved = await store.change(change, events)
    show(saved.doc, saved.activity)
    return saved.doc
  } catch (error) {
    show(local)
    throw error
  }
}

/** The signed-in user's store, loading Firebase on first use. */
export async function stackStore(): Promise<StackStore> {
  const { getFirebaseServices } = await import('../lib/firebase')
  const { db, auth } = getFirebaseServices()
  await auth.authStateReady()
  if (!auth.currentUser) throw new Error('Sign in to use stacks.')
  return createStackStore(db, auth.currentUser.uid)
}
