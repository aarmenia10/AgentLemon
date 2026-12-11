import { useState } from 'react'
import { Check, Download } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import type { AgentManifest } from '@/types/agent'
import type { SkillManifest } from '@/types/skill'
import { secondaryButtonClass } from '../ui'

const copyId = (id: string) =>
  id.slice(0, 1400).replace(/-+$/, '') +
  '-copy-' +
  crypto.randomUUID().slice(0, 8)

/**
 * Saves a private copy of a public agent or skill to the signed-in user's
 * My items. Same copy the council member page makes: a new id, private, and
 * the saver as author. Pressing again after a save would make a second copy,
 * so the button stays on "Saved" until the page is left.
 */
export function SaveCopyButton({
  item,
  ready = true,
}: {
  item:
    | { kind: 'agent'; manifest: AgentManifest }
    | { kind: 'skill'; manifest: SkillManifest }
  /** False while a skill's files are still loading. */
  ready?: boolean
}) {
  const kind = item.kind
  async function save(id: string) {
    // Loaded on press, so browsing pages never pull in Firestore code.
    if (item.kind === 'agent') {
      const { createAgent } = await import('@/services/agents')
      await createAgent({ ...item.manifest, id, visibility: 'private' })
    } else {
      const { createSkill } = await import('@/services/skills')
      await createSkill({ ...item.manifest, id, visibility: 'private' })
    }
  }
  const { user, openSignIn } = useAuth()
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        className={secondaryButtonClass}
        disabled={busy || saved || !ready}
        onClick={async () => {
          if (!user) {
            openSignIn({ reason: `Sign in to save this ${kind} to My items.` })
            return
          }
          if (!user.emailVerified) {
            setError(
              `Confirm your email address before saving a ${kind}. Settings can send the link again.`,
            )
            return
          }
          setBusy(true)
          setError('')
          try {
            await save(copyId(item.manifest.id))
            setSaved(true)
          } catch (caught) {
            setError(
              caught instanceof Error
                ? caught.message
                : `Could not save this ${kind}.`,
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        {saved ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )}
        {saved ? 'Saved to My items' : busy ? 'Saving…' : 'Save to My items'}
      </button>
      {saved && (
        <p role="status" className="text-xs text-fg-muted">
          A private copy is in My items.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}
