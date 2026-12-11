import { Bot, ChevronRight, Layers, UsersRound } from 'lucide-react'
import {
  ItemSaveActions,
  loadPublicManifest,
} from '@/components/detail/ItemSaveActions'
import { CHAT_LINK_REL } from '@/lib/chat'
import type { HomeItem } from '@/lib/homeFeed'
import { Link } from '@/router/Router'

const KINDS = {
  agent: ['Agent', Bot],
  skill: ['Skill', Layers],
  council: ['Council', UsersRound],
} as const

/**
 * A public catalog item shared in a message. The whole card opens its page
 * (a stretched link), and agents and skills carry Save and Add to stack
 * buttons that sit above the link.
 */
export function ChatItemCard({ item }: { item: HomeItem }) {
  const [label, Icon] = KINDS[item.kind]
  return (
    <div className="group relative min-w-0 rounded-xl border border-line bg-surface px-3 py-2.5 transition hover:border-accent-fg hover:bg-surface-2 hover:shadow-lift focus-within:border-accent-fg">
      <div className="flex min-w-0 items-center gap-3">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-accent-fg" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-fg-muted">
            {label}
            {item.authorHandle ? ` · @${item.authorHandle}` : ''}
          </p>
          <Link
            to={item.to}
            rel={CHAT_LINK_REL}
            className="block cursor-pointer font-medium text-fg [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-xl after:content-[''] group-hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-fg"
          >
            {item.name}
          </Link>
          {item.description && (
            <p className="mt-0.5 line-clamp-2 text-xs text-fg-muted">
              {item.description}
            </p>
          )}
        </div>
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-fg-muted transition group-hover:translate-x-0.5 group-hover:text-accent-fg"
        />
      </div>
      {item.kind !== 'council' && (
        <div className="relative z-10 mt-2.5">
          <ItemSaveActions
            kind={item.kind}
            id={item.id}
            compact
            load={() =>
              loadPublicManifest(item.kind as 'agent' | 'skill', item.id)
            }
          />
        </div>
      )}
    </div>
  )
}
