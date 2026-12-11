import { useEffect, useState } from 'react'
import { secondaryButton, textLink } from '@/components/studio/parts'
import { Link } from '@/router/Router'
import {
  liftChatRestriction,
  listChatBans,
  listChatMutes,
  type ChatCursor,
  type ChatRestrictionRow,
} from '@/services/chat'

const rowKey = (row: ChatRestrictionRow) => `${row.roomId ?? 'ban'}/${row.uid}`
const expired = (row: ChatRestrictionRow, now: number) =>
  row.ends_at !== null && row.ends_at.toMillis() <= now

export function ChatRestrictionRegistry() {
  const [rows, setRows] = useState<ChatRestrictionRow[] | null>(null)
  const [cursors, setCursors] = useState<{
    bans: ChatCursor | null
    mutes: ChatCursor | null
  }>({ bans: null, mutes: null })
  const [showExpired, setShowExpired] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const now = Date.now()

  async function load(more = false) {
    setError('')
    setBusy(true)
    try {
      const [bans, mutes] = await Promise.all([
        more && !cursors.bans
          ? { rows: [], cursor: null }
          : listChatBans(more ? (cursors.bans ?? undefined) : undefined),
        more && !cursors.mutes
          ? { rows: [], cursor: null }
          : listChatMutes(more ? (cursors.mutes ?? undefined) : undefined),
      ])
      setCursors({ bans: bans.cursor, mutes: mutes.cursor })
      setRows((current) => [
        ...(more ? (current ?? []) : []),
        ...bans.rows,
        ...mutes.rows,
      ])
    } catch {
      setError('Could not load mutes and bans. Try again.')
      setRows((current) => current ?? [])
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void load()
    // Load once when the section opens.
  }, [])

  async function lift(row: ChatRestrictionRow) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await liftChatRestriction(row.uid, row.roomId ?? undefined)
      setRows(
        (current) =>
          current?.filter((other) => rowKey(other) !== rowKey(row)) ?? null,
      )
      setNotice(
        `${row.roomId ? 'Mute' : 'Ban'} lifted for ${row.handle ? `@${row.handle}` : row.uid}.`,
      )
    } catch {
      setError('Could not lift this restriction. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const visible = (rows ?? [])
    .filter((row) => showExpired || !expired(row, now))
    .sort(
      (a, b) =>
        Number(a.roomId !== null) - Number(b.roomId !== null) ||
        (a.ends_at?.toMillis() ?? Infinity) -
          (b.ends_at?.toMillis() ?? Infinity),
    )
  const hiddenCount = (rows?.length ?? 0) - visible.length
  const more = cursors.bans !== null || cursors.mutes !== null

  return (
    <section aria-labelledby="chat-restrictions-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="chat-restrictions-heading" className="text-xl font-semibold">
          Muted and banned users
        </h2>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => void load()}
          disabled={busy}
        >
          Refresh list
        </button>
      </div>
      <label className="flex w-fit items-center gap-2">
        <input
          type="checkbox"
          checked={showExpired}
          onChange={(event) => setShowExpired(event.target.checked)}
        />
        Show expired
      </label>
      {error && (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {rows === null ? (
        <p role="status">Loading mutes and bans…</p>
      ) : visible.length === 0 && !error ? (
        <p>
          {hiddenCount > 0
            ? `No active mutes or bans. ${hiddenCount} expired.`
            : 'Nobody is muted or banned.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((row) => (
            <li
              key={rowKey(row)}
              className="space-y-1 rounded-xl border border-line bg-surface p-3.5 [overflow-wrap:anywhere]"
            >
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="font-semibold">
                  {row.handle ? `@${row.handle}` : row.uid}
                </p>
                <span className="text-sm font-medium">
                  {row.roomId ? 'Muted in' : 'Banned from all rooms'}
                </span>
                {row.roomId && (
                  <Link to={`/rooms/${row.roomId}`} className={textLink}>
                    /{row.roomId}
                  </Link>
                )}
                {expired(row, now) && (
                  <span className="text-xs text-fg-muted">Expired</span>
                )}
              </div>
              <p className="text-fg-muted">
                {row.ends_at
                  ? `Ends ${row.ends_at.toDate().toLocaleString()}`
                  : 'No end date'}
                {' · '}
                By{' '}
                {row.createdByHandle
                  ? `@${row.createdByHandle}`
                  : row.created_by}
                {row.created_at &&
                  ` on ${row.created_at.toDate().toLocaleDateString()}`}
              </p>
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={() => void lift(row)}
                aria-label={`Lift ${row.roomId ? 'mute' : 'ban'} for ${row.handle ?? row.uid}`}
              >
                Lift now
              </button>
            </li>
          ))}
        </ul>
      )}
      {more && (
        <button
          type="button"
          className={secondaryButton}
          disabled={busy}
          onClick={() => void load(true)}
        >
          Load more
        </button>
      )}
    </section>
  )
}
