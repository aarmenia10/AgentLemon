import { useEffect, useState, type FormEvent } from 'react'
import { Bot, Layers, Plus, UsersRound } from 'lucide-react'
import {
  inputClass,
  primaryButton,
  secondaryButton,
  textLink,
} from '@/components/studio/parts'
import { CHAT_LINK_REL } from '@/lib/chat'
import type { HomeItem } from '@/lib/homeFeed'
import { Link } from '@/router/Router'
import type { Stack } from '@/types/stack'
import { ChatDialog } from './ChatDialog'

const KINDS = {
  agent: ['Agent', Bot],
  skill: ['Skill', Layers],
  council: ['Council', UsersRound],
} as const

export function ChatItemCard({ item, uid }: { item: HomeItem; uid: string }) {
  const [label, Icon] = KINDS[item.kind]
  const [picker, setPicker] = useState(false)
  const [status, setStatus] = useState('')
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-line bg-surface px-3 py-2">
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          aria-hidden="true"
          className="mt-1 size-4 shrink-0 text-accent-fg"
        />
        <div className="min-w-0">
          <p className="text-xs text-fg-muted">{label}</p>
          <Link
            to={item.to}
            rel={CHAT_LINK_REL}
            className={`${textLink} [overflow-wrap:anywhere]`}
          >
            {item.name}
          </Link>
        </div>
      </div>
      <button
        type="button"
        className={`${secondaryButton} min-h-9 px-3 text-xs`}
        onClick={() => setPicker(true)}
      >
        <Plus className="size-4" aria-hidden="true" /> Add to my stack
      </button>
      {status && (
        <p className="basis-full text-xs text-fg-muted" role="status">
          {status}
        </p>
      )}
      {picker && (
        <StackPicker
          item={item}
          uid={uid}
          close={() => setPicker(false)}
          added={(stack) => {
            setStatus(`Added to ${stack}.`)
            setPicker(false)
          }}
        />
      )}
    </div>
  )
}

function StackPicker({
  item,
  uid,
  close,
  added,
}: {
  item: HomeItem
  uid: string
  close: () => void
  added: (stack: string) => void
}) {
  const [stacks, setStacks] = useState<Stack[] | null>(null)
  const [choice, setChoice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    import('@/services/stackStore')
      .then(({ stackStore }) => stackStore())
      .then((store) => store.load())
      .then(({ doc }) => {
        if (!active) return
        setStacks(doc?.stacks ?? [])
        setChoice(doc?.stacks[0]?.id ?? '')
      })
      .catch(() => {
        if (active) setError('Could not load your stacks. Try again.')
      })
    return () => {
      active = false
    }
  }, [])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const target = stacks?.find(({ id }) => id === choice)
    if (!target || busy) return
    setBusy(true)
    setError('')
    try {
      const { addChatItemToStack } = await import('@/services/chatStack')
      await addChatItemToStack(uid, item, target.id)
      added(target.name)
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Could not add this item. Try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <ChatDialog title="Add to my stack" close={close} busy={busy}>
      <form onSubmit={add} className="space-y-4">
        <p className="break-words font-medium">{item.name}</p>
        {stacks === null && !error && <p role="status">Loading your stacks…</p>}
        {stacks?.length === 0 && (
          <p>
            Set up a stack before adding this item.{' '}
            <Link to="/stacks" className={textLink}>
              Open Stacks
            </Link>
          </p>
        )}
        {!!stacks?.length && (
          <>
            <p className="text-fg-muted">
              Items you don’t own are saved as private copies in My items.
            </p>
            <label className="block space-y-1">
              <span>Choose a stack</span>
              <select
                className={`${inputClass()} h-10`}
                value={choice}
                onChange={(event) => setChoice(event.target.value)}
              >
                {stacks.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="text-danger-text">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className={secondaryButton}
          >
            Close
          </button>
          {!!stacks?.length && (
            <button
              type="submit"
              className={primaryButton}
              disabled={busy || !choice}
            >
              {busy ? 'Adding…' : 'Add item'}
            </button>
          )}
        </div>
      </form>
    </ChatDialog>
  )
}
