import {
  ScriptNotice,
  useSkillHasScripts,
} from '@/components/skills/ScriptNotice'
import { useState } from 'react'
import { Check, Download, Layers } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { ChatDialog } from '@/components/chat/ChatDialog'
import { BookmarkButton } from '@/components/profile/BookmarkButton'
import { textLink } from '@/components/studio/parts'
import { agentRepository } from '@/lib/agentRepository'
import { addPin } from '@/lib/stackPins'
import { appLabel } from '@/lib/stacks'
import { skillRepository } from '@/lib/skillRepository'
import { Link } from '@/router/Router'
import type { AgentManifest } from '@/types/agent'
import type { SkillManifest } from '@/types/skill'
import type { StacksDoc } from '@/types/stack'
import { cn } from '../ui'

type Manifest = AgentManifest | SkillManifest

export const copyId = (id: string) =>
  id.slice(0, 1400).replace(/-+$/, '') +
  '-copy-' +
  crypto.randomUUID().slice(0, 8)

/** The public manifest of an agent or skill, for places that only know its id. */
export async function loadPublicManifest(
  kind: 'agent' | 'skill',
  id: string,
): Promise<Manifest> {
  if (kind === 'agent') {
    const agent = await agentRepository.getAgent(id)
    if (!agent) throw new Error('This agent is no longer public.')
    return agent
  }
  const { skills } = await skillRepository.listSkills()
  const entry = skills.find((skill) => skill.id === id)
  if (!entry) throw new Error('This skill is no longer public.')
  return skillRepository.getSkillVersion(id, entry.version)
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-full bg-surface-2 font-semibold text-fg transition duration-200 hover:-translate-y-0.5 hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-50'

/**
 * Two buttons for a public agent or skill: Save to My items (a private copy,
 * made exactly as the council member page makes one) and Add to stack (a
 * link pinned at this version on one of the user's own stacks, with credit to
 * the author; README section 4, 2026-12-11 and 2026-12-12). Firestore code loads only when a button is pressed.
 */
export function ItemSaveActions({
  kind,
  load,
  ready = true,
  compact = false,
  id,
}: {
  /** The public item's id. Shows a Bookmark button for the Saved tab. */
  id?: string
  kind: 'agent' | 'skill'
  /** Resolves to the full manifest. Called when a button is pressed. */
  load: () => Promise<Manifest>
  /** False while a skill's files are still loading. */
  ready?: boolean
  compact?: boolean
}) {
  const { user, openSignIn } = useAuth()
  const [copy, setCopy] = useState<string | null>(null)
  const [pinned, setPinned] = useState<{
    stack: string
    version: string
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [stacks, setStacks] = useState<StacksDoc | 'none' | null>(null)

  const scripts = useSkillHasScripts(kind === 'skill' ? id : undefined)
  const size = compact ? 'h-9 px-3 text-xs' : 'h-11 px-6 text-sm'
  const noun = kind === 'agent' ? 'agent' : 'skill'

  function allowed() {
    if (!user) {
      openSignIn({ reason: `Sign in to save this ${noun} to My items.` })
      return false
    }
    if (!user.emailVerified) {
      setError(
        `Confirm your email address before saving a ${noun}. Settings can send the link again.`,
      )
      return false
    }
    return true
  }

  async function ensureCopy(): Promise<string> {
    if (copy) return copy
    const manifest = await load()
    const id = copyId(manifest.id)
    if (kind === 'agent') {
      const { createAgent } = await import('@/services/agents')
      await createAgent({
        ...(manifest as AgentManifest),
        id,
        visibility: 'private',
      })
    } else {
      const { createSkill } = await import('@/services/skills')
      await createSkill({
        ...(manifest as SkillManifest),
        id,
        visibility: 'private',
      })
    }
    setCopy(id)
    return id
  }

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : `Could not save this ${noun}.`,
      )
    } finally {
      setBusy(false)
    }
  }

  async function openStacks() {
    if (!allowed()) return
    await run(async () => {
      const { stackStore } = await import('@/services/stackStore')
      const { doc } = await (await stackStore()).load()
      setStacks(doc && doc.stacks.length ? doc : 'none')
    })
  }

  async function addTo(doc: StacksDoc, stackId: string) {
    const stack = doc.stacks.find((entry) => entry.id === stackId)!
    setStacks(null)
    await run(async () => {
      const manifest = await load()
      const { stackPinStore } = await import('@/services/stackStore')
      await (
        await stackPinStore()
      ).change((current) =>
        addPin(
          current,
          {
            kind,
            id: manifest.id,
            version: manifest.version,
            name: manifest.name,
            author: manifest.author.name,
          },
          stackId,
          new Date(),
        ),
      )
      setPinned({ stack: stack.name, version: manifest.version })
    })
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={cn(base, size)}
          disabled={busy || !!copy || !ready}
          onClick={() => {
            if (allowed()) void run(async () => void (await ensureCopy()))
          }}
        >
          {copy ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          {copy ? 'Saved' : busy ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          className={cn(base, size)}
          disabled={busy || !!pinned || !ready}
          onClick={() => void openStacks()}
        >
          {pinned ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Layers className="size-4" aria-hidden="true" />
          )}
          {pinned ? 'On a stack' : 'Add to stack'}
        </button>
        {id && <BookmarkButton kind={kind} id={id} compact={compact} />}
      </div>
      {scripts && <ScriptNotice compact={compact} />}
      {(copy || pinned) && (
        <p role="status" className="text-xs text-fg-muted">
          {[
            copy && 'A private copy is in My items.',
            pinned &&
              `Pinned at v${pinned.version} on your ${pinned.stack} stack. It changes only if you choose to update.`,
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger-text">
          {error}
        </p>
      )}
      {stacks && (
        <ChatDialog title="Add to which stack?" close={() => setStacks(null)}>
          {stacks === 'none' ? (
            <p>
              You have no stacks yet.{' '}
              <Link to="/stacks" className={textLink}>
                Set up stacks
              </Link>{' '}
              first, then add this {noun}.
            </p>
          ) : (
            <>
              <p className="mb-3 text-fg-muted">
                This {noun} is pinned at its current version, with credit to its
                author. It never changes unless you choose to update it.
              </p>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {stacks.stacks.map((stack) => (
                  <li key={stack.id}>
                    <button
                      type="button"
                      onClick={() => void addTo(stacks, stack.id)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-2"
                    >
                      <span className="font-medium [overflow-wrap:anywhere]">
                        {stack.name}
                      </span>
                      <span className="shrink-0 text-xs text-fg-muted">
                        {appLabel(stack.app)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ChatDialog>
      )}
    </div>
  )
}
