import { Bot, ChevronRight, Layers, UsersRound } from 'lucide-react'
import { CHAT_LINK_REL } from '@/lib/chat'
import type { HomeItem } from '@/lib/homeFeed'
import { Link } from '@/router/Router'

const KINDS = {
  agent: ['Agent', Bot],
  skill: ['Skill', Layers],
  council: ['Council', UsersRound],
} as const

/** A public catalog item shared in a message. The whole card opens its page. */
export function ChatItemCard({ item }: { item: HomeItem }) {
  const [label, Icon] = KINDS[item.kind]
  return (
    <Link
      to={item.to}
      rel={CHAT_LINK_REL}
      className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 transition hover:border-accent-fg hover:bg-surface-2 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-fg"
    >
      <Icon aria-hidden="true" className="size-5 shrink-0 text-accent-fg" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-fg-muted">
          {label}
          {item.authorHandle ? ` · @${item.authorHandle}` : ''}
        </span>
        <span className="block font-medium text-fg [overflow-wrap:anywhere] group-hover:underline">
          {item.name}
        </span>
        {item.description && (
          <span className="mt-0.5 line-clamp-2 block text-xs text-fg-muted">
            {item.description}
          </span>
        )}
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 text-fg-muted transition group-hover:translate-x-0.5 group-hover:text-accent-fg"
      />
    </Link>
  )
}
