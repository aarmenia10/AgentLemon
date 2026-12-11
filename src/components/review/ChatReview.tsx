import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import {
  inputClass,
  primaryButton,
  secondaryButton,
} from '@/components/studio/parts'
import { MAX_SLOW_MODE, PREMADE_ROOMS, type ChatSettings } from '@/lib/chat'
import {
  getChatSettings,
  listChatRooms,
  saveChatSettings,
  seedChatRooms,
  updateChatRoom,
  type ChatRoom,
} from '@/services/chat'
import { ChatReportQueue } from './ChatReportQueue'
import { ChatRestrictionRegistry } from './ChatRestrictionRegistry'

const SETTINGS = [
  {
    key: 'follower_threshold',
    label: 'Followers required to create a custom room',
    min: 0,
    max: 1_000_000_000,
  },
  {
    key: 'non_public_room_member_cap',
    label: 'Followers-only room member cap',
    min: 1,
    max: 1_000_000,
  },
  {
    key: 'default_slow_mode_seconds',
    label: 'Default slow mode in seconds',
    min: 0,
    max: MAX_SLOW_MODE,
  },
] as const

export function ChatReview() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState<ChatRoom[] | null>(null)
  const [settings, setSettings] = useState<ChatSettings | null>(null)
  const [error, setError] = useState('')
  const [seedBusy, setSeedBusy] = useState(false)
  const [seedStatus, setSeedStatus] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([listChatRooms(), getChatSettings()])
      .then(([rooms, settings]) => {
        if (active) {
          setRooms(rooms)
          setSettings(settings)
        }
      })
      .catch(() => {
        if (active)
          setError('Could not load rooms and settings. Reload to try again.')
      })
    return () => {
      active = false
    }
  }, [])
  if (!user) return null
  const uid = user.uid
  const missing = PREMADE_ROOMS.filter(
    ({ id }) => !rooms?.some((room) => room.id === id),
  ).length

  async function seed() {
    if (seedBusy) return
    setError('')
    setSeedStatus('')
    setSeedBusy(true)
    try {
      await seedChatRooms(uid)
      setRooms(await listChatRooms())
      setSeedStatus('All six premade rooms are set up.')
    } catch {
      setError('Could not complete room setup. Try again.')
    } finally {
      setSeedBusy(false)
    }
  }
  return (
    <div className="mt-6 space-y-8">
      <section className="space-y-3" aria-labelledby="chat-rooms-heading">
        <h2 id="chat-rooms-heading" className="text-xl font-semibold">
          Premade rooms
        </h2>
        <button
          type="button"
          className={primaryButton}
          disabled={seedBusy || rooms === null || missing === 0}
          onClick={() => void seed()}
        >
          {seedBusy
            ? 'Creating rooms…'
            : missing === 0
              ? 'All six rooms created'
              : 'Create six premade rooms'}
        </button>
        {error && (
          <p role="alert" className="text-danger-text">
            {error}
          </p>
        )}
        {seedStatus && <p role="status">{seedStatus}</p>}
        {!rooms && !error && <p role="status">Loading rooms…</p>}
        {rooms?.map((room) => (
          <RoomControls key={room.id} room={room} />
        ))}
      </section>
      {settings && <SettingsForm settings={settings} />}
      <ChatReportQueue uid={uid} />
      <ChatRestrictionRegistry />
    </div>
  )
}

function RoomControls({ room }: { room: ChatRoom }) {
  const [slow, setSlow] = useState(String(room.slow_mode_seconds))
  const [archived, setArchived] = useState(room.archived)
  const [savedSlow, setSavedSlow] = useState(room.slow_mode_seconds)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  async function save(
    change: { slow_mode_seconds: number } | { archived: boolean },
  ) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await updateChatRoom(room.id, change)
      if ('archived' in change) {
        setArchived(change.archived)
        setNotice(change.archived ? 'Room archived.' : 'Room reopened.')
      } else {
        setSavedSlow(change.slow_mode_seconds)
        setNotice('Slow mode saved.')
      }
    } catch {
      setError('Could not update this room. Try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <article className="space-y-2 rounded-xl border border-line bg-surface p-3.5">
      <h3 className="font-semibold">
        {room.name}
        {archived && (
          <span className="ml-2 text-xs font-normal text-fg-muted">
            Archived
          </span>
        )}
      </h3>
      <p className="text-fg-muted">{room.description}</p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void save({ slow_mode_seconds: Number(slow) })
        }}
      >
        <label className="block max-w-full space-y-1">
          <span className="block">Slow mode (seconds)</span>
          <input
            className={`${inputClass()} h-10 max-w-36`}
            type="number"
            min={0}
            max={MAX_SLOW_MODE}
            step={1}
            required
            value={slow}
            onChange={(event) => setSlow(event.target.value)}
            aria-label={`Slow mode for ${room.name} in seconds`}
          />
        </label>
        <button
          type="submit"
          className={secondaryButton}
          disabled={busy || slow === '' || Number(slow) === savedSlow}
        >
          Save slow mode
        </button>
        <button
          type="button"
          className={secondaryButton}
          disabled={busy}
          onClick={() => void save({ archived: !archived })}
        >
          {archived ? 'Reopen room' : 'Archive room'}
        </button>
      </form>
      {error && (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
    </article>
  )
}

function SettingsForm({ settings }: { settings: ChatSettings }) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await saveChatSettings({
        follower_threshold: Number(values.get('follower_threshold')),
        non_public_room_member_cap: Number(
          values.get('non_public_room_member_cap'),
        ),
        default_slow_mode_seconds: Number(
          values.get('default_slow_mode_seconds'),
        ),
      })
      setNotice('Chat settings saved.')
    } catch {
      setError('Could not save chat settings. Try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section aria-labelledby="chat-settings-heading" className="space-y-3">
      <h2 id="chat-settings-heading" className="text-xl font-semibold">
        Chat settings
      </h2>
      <p className="text-fg-muted">
        The default slow mode applies to new rooms. Follower settings take
        effect when custom rooms launch.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <fieldset disabled={busy} className="grid min-w-0 gap-2 sm:grid-cols-3">
          {SETTINGS.map(({ key, label, min, max }) => (
            <label key={key} className="flex flex-col justify-between gap-1">
              {label}
              <input
                className={`${inputClass()} h-10`}
                type="number"
                name={key}
                min={min}
                max={max}
                step={1}
                defaultValue={settings[key]}
                required
              />
            </label>
          ))}
        </fieldset>
        <button type="submit" className={primaryButton} disabled={busy}>
          {busy ? 'Saving…' : 'Save settings'}
        </button>
        {error && (
          <p role="alert" className="text-danger-text">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
      </form>
    </section>
  )
}
