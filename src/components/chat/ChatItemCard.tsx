import { Bot, Layers, UsersRound } from 'lucide-react'
import { textLink } from '@/components/studio/parts'
import { CHAT_LINK_REL } from '@/lib/chat'
import type { HomeItem } from '@/lib/homeFeed'
import { Link } from '@/router/Router'

const KINDS = {
  agent: ['Agent', Bot],
  skill: ['Skill', Layers],
  council: ['Council', UsersRound],
} as const

/** A public catalog item linked in a message. It links to the item's page. */
export function ChatItemCard({ item }: { item: HomeItem }) {
  const [label, Icon] = KINDS[item.kind]
  return (
    <div className="flex min-w-0 items-start gap-2.5 rounded-xl border border-line bg-surface px-3 py-2">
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
  )
}
