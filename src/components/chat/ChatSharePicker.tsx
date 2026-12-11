import { useId, useMemo, useState } from 'react'
import { Bot, Layers, UsersRound } from 'lucide-react'
import { inputClass } from '@/components/studio/parts'
import { cn } from '@/components/ui'
import { searchChatShareItems, type ChatShareFilter } from '@/lib/chat'
import type { HomeItem } from '@/lib/homeFeed'
import { ChatDialog } from './ChatDialog'

const FILTERS: [ChatShareFilter, string][] = [
  ['all', 'All'],
  ['skill', 'Skills'],
  ['agent', 'Agents'],
  ['council', 'Councils'],
]
const ICONS = { agent: Bot, skill: Layers, council: UsersRound } as const
const LABELS = { agent: 'Agent', skill: 'Skill', council: 'Council' } as const

/** Pick a public agent, skill or council to add to the message as a card. */
export function ChatSharePicker({
  items,
  close,
  pick,
}: {
  items: ReadonlyMap<string, HomeItem>
  close: () => void
  pick: (item: HomeItem) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ChatShareFilter>('all')
  const searchId = useId()
  const results = useMemo(
    () => searchChatShareItems(items.values(), query, filter),
    [items, query, filter],
  )
  return (
    <ChatDialog title="Share a skill or agent" close={close}>
      <p className="mb-3 text-fg-muted">
        Public items only. Members who tap the card open its page.
      </p>
      <label htmlFor={searchId} className="mb-1 block font-medium">
        Search
      </label>
      <input
        id={searchId}
        type="search"
        autoFocus
        className={inputClass()}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Name, topic or author"
      />
      <div role="group" aria-label="Type" className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium',
              filter === value
                ? 'border-accent-fg bg-surface-2 text-fg'
                : 'border-line text-fg-muted hover:bg-surface-2',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
        {results.map((item) => {
          const Icon = ICONS[item.kind]
          return (
            <li key={`${item.kind}:${item.id}`}>
              <button
                type="button"
                onClick={() => pick(item)}
                className="flex w-full min-w-0 items-start gap-2.5 px-3 py-2 text-left hover:bg-surface-2"
              >
                <Icon
                  aria-hidden="true"
                  className="mt-1 size-4 shrink-0 text-accent-fg"
                />
                <span className="min-w-0">
                  <span className="block text-xs text-fg-muted">
                    {LABELS[item.kind]}
                    {item.authorHandle ? ` · @${item.authorHandle}` : ''}
                  </span>
                  <span className="block font-medium [overflow-wrap:anywhere]">
                    {item.name}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {results.length === 0 && (
        <p role="status" className="mt-3 text-fg-muted">
          {items.size === 0
            ? 'The catalog is still loading.'
            : 'Nothing matches. Try another word.'}
        </p>
      )}
    </ChatDialog>
  )
}
