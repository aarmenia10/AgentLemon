/**
 * The Live chip and the listener bookkeeping behind it. Pure: no React, no
 * Firebase, so tests import it.
 */

import { describeServiceError } from '@/lib/studioErrors'

/** Keep SDK diagnostics out of the page while preserving stack-specific messages. */
export function describeStackLoadError(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error)
    return describeServiceError(error, 'list')
  return error instanceof Error
    ? error.message
    : 'Your stacks could not be read.'
}

/** What the listener is doing right now. */
export type Connection = 'connecting' | 'live' | 'offline'

/** What the chip says. */
export type LiveStatus = 'live' | 'paused' | 'offline' | 'connecting'

export const LIVE_LABEL: Record<LiveStatus, string> = {
  live: 'Live',
  paused: 'Paused',
  offline: 'Offline',
  connecting: 'Connecting',
}

/** The chip's info text, word for word. */
export const LIVE_INFO =
  "Shows when an AI opens, reads or saves your items through AgentLemon, and when you move things here. It can't see chats or councils while they run."

/** One line under the info text that says why the chip reads what it does. */
export const LIVE_STATE_NOTE: Record<LiveStatus, string> = {
  live: 'Connected now: changes show up within a second or two.',
  paused: 'Paused while this tab is hidden. It reconnects when you come back.',
  offline:
    'Not connected. What you see may be out of date; it retries on its own.',
  connecting: 'Connecting…',
}

/**
 * Hidden beats everything (the listener is off on purpose); otherwise the
 * chip follows the listener. "Live" only while it is really connected.
 */
export function liveStatus(
  visible: boolean,
  connection: Connection,
): LiveStatus {
  if (!visible) return 'paused'
  return connection
}

/** JSON with object keys sorted, so two equal documents give one string. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) => {
    if (!inner || typeof inner !== 'object' || Array.isArray(inner))
      return inner
    return Object.fromEntries(
      Object.entries(inner as Record<string, unknown>).sort(([a], [b]) =>
        a < b ? -1 : a > b ? 1 : 0,
      ),
    )
  })
}

/**
 * True when two stored documents hold the same data, whatever their key
 * order. The page uses it to drop a snapshot that only echoes a write it
 * already shows, so nothing renders or animates twice.
 */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return stableJson(a) === stableJson(b)
}

/**
 * Whether a snapshot that arrived during one of the page's own writes should
 * still be shown once the write is done. An older document (written before
 * ours) would flash the page back a step, so it is dropped; the listener
 * always sends the newest state again after the commit.
 */
export function isStale(
  incoming: { updated_at: string } | null,
  current: { updated_at: string } | null,
): boolean {
  if (!incoming || !current) return false
  return incoming.updated_at < current.updated_at
}

/** Run optimistic writes in order, so a rollback cannot undo another write. */
export function createStackWriteQueue() {
  let tail = Promise.resolve()
  return <T>(write: () => Promise<T>): Promise<T> => {
    const result = tail.then(write)
    tail = result.then(
      () => {},
      () => {},
    )
    return result
  }
}

/** Wait before listening again after an error: 5, 10, 20, 40, then 60 s. */
export function retryDelay(attempt: number): number {
  return Math.min(60, 5 * 2 ** Math.max(0, attempt)) * 1000
}
