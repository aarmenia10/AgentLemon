import { useEffect, useState } from 'react'
import { AgentGrid } from '@/components/AgentGrid'
import { AgentDetailModal } from '@/components/detail/AgentDetailModal'
import { MyCouncils } from '@/components/councils/MyCouncils'
import { FriendSkills } from '@/components/skills/FriendSkills'
import { listSharedAgents } from '@/services/agents'
import type { AgentRecord } from '@/types/agent'

export interface FriendCount {
  count: number
  more: boolean
}
export type FriendCounts = Record<
  'agents' | 'skills' | 'councils',
  FriendCount | null
>

const AGENT_PAGE = 50

/**
 * How many friends-only items a friend has shared. One page of each kind, so
 * "20+" means at least that many. Runs only for accepted friends.
 */
export function useFriendCounts(uid: string | null, enabled: boolean) {
  const [counts, setCounts] = useState<FriendCounts | null>(null)
  useEffect(() => {
    if (!enabled || !uid) return
    let live = true
    ;(async () => {
      const [agents, skills, councils] = await Promise.all([
        listSharedAgents(uid, AGENT_PAGE).then(
          (page) => ({ count: page.items.length, more: Boolean(page.cursor) }),
          () => null,
        ),
        import('@/services/skills').then(
          async (api) => {
            const page = await api.listSharedSkills(uid, api.SKILL_PAGE_MAX)
            return { count: page.items.length, more: Boolean(page.cursor) }
          },
          () => null,
        ),
        import('@/services/councilStore').then(
          async (api) => {
            const page = await (await api.councilStore()).listShared(uid)
            return { count: page.items.length, more: Boolean(page.cursor) }
          },
          () => null,
        ),
      ]).catch(() => [null, null, null] as const)
      if (live) setCounts({ agents, skills, councils })
    })()
    return () => {
      live = false
    }
  }, [uid, enabled])
  return counts
}

/** A friend's friends-only agents, for the Agents tab. */
export function FriendAgents({ uid }: { uid: string }) {
  const [agents, setAgents] = useState<AgentRecord[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    listSharedAgents(uid, AGENT_PAGE)
      .then((page) => live && setAgents(page.items))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [uid])
  const opened = agents?.find((agent) => agent.id === open) ?? null
  if (!failed && agents?.length === 0) return null
  return (
    <section aria-labelledby="friend-agents" className="mt-10">
      <h3 id="friend-agents" className="mb-4 text-xl font-semibold">
        Shared with friends
      </h3>
      <AgentGrid
        agents={agents ?? []}
        status={failed ? 'error' : agents ? 'ready' : 'loading'}
        onOpen={(agent) => setOpen(agent.id)}
        onReset={() => {}}
      />
      {opened && (
        <AgentDetailModal
          key={opened.id}
          agent={opened}
          onClose={() => setOpen(null)}
          installable={false}
        />
      )}
    </section>
  )
}

export function FriendSkillsSection({
  uid,
  name,
}: {
  uid: string
  name: string
}) {
  return (
    <section aria-label="Skills shared with friends" className="mt-10">
      <h3 className="mb-3 text-xl font-semibold">Shared with friends</h3>
      <FriendSkills uid={uid} name={name} />
    </section>
  )
}

export function FriendCouncilsSection({ uid }: { uid: string }) {
  return (
    <section aria-label="Councils shared with friends" className="mt-10">
      <h3 className="mb-3 text-xl font-semibold">Shared with friends</h3>
      <MyCouncils owner={uid} />
    </section>
  )
}
