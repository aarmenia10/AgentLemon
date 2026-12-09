import { Plus } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { primaryButtonClass } from '@/components/ui'
import type { CouncilRecord } from '@/types/council'

const CouncilBuilder = lazy(() =>
  import('./CouncilBuilder').then((m) => ({ default: m.CouncilBuilder })),
)

/**
 * The builder loads when it is first opened, so the page does not carry it
 * for people who never build a council.
 */
export function NewCouncilButton({
  label = 'New council',
  onCreated,
}: {
  label?: string
  onCreated?: (record: CouncilRecord) => void
}) {
  const { status, user, openSignIn } = useAuth()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className={primaryButtonClass}
        aria-haspopup="dialog"
        disabled={status === 'restoring'}
        onClick={() => {
          if (!user) {
            openSignIn({ reason: 'Sign in to build a council.' })
            return
          }
          setNote('')
          setOpen(true)
        }}
      >
        <Plus className="size-4" aria-hidden="true" />
        {label}
      </button>
      {note && (
        <p role="status" className="text-sm text-fg-muted">
          {note}
        </p>
      )}
      {open && user && (
        <Suspense fallback={null}>
          <CouncilBuilder
            onClose={() => setOpen(false)}
            onCreated={(record) => {
              if (record) {
                onCreated?.(record)
                setNote(`Saved ${record.name} as a private council.`)
              } else {
                setNote(
                  onCreated
                    ? 'Saved. Reload to see it in the list.'
                    : 'Saved as a private council. Find it in My items.',
                )
              }
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
