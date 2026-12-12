import { useEffect, useState } from 'react'
import { Link } from '@/router/Router'
import { smallButton } from '@/components/studio/parts'

type Reason = { quote: string; why: string; fix: string }
type Loaded = {
  state?: string
  reasons: Reason[]
}

/**
 * The status of an item the author made public: Under review, or Not approved
 * with the reasons. Held, escalated and queued items all read as Under review,
 * because who looks at it is not the author's concern. Reads only the
 * author's own `safety_reviews` document.
 */
export function ReviewNote({
  kind,
  id,
  visibility,
  status,
  editStatus,
  editTo,
}: {
  kind: 'agent' | 'skill' | 'council'
  id: string
  visibility: string
  status: string
  /** Review status of a pending change to an item that is already live. */
  editStatus?: string
  /** Where the author fixes and resubmits, when the item can be edited. */
  editTo?: string
}) {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const waiting = visibility === 'public' && status === 'pending'
  const rejected =
    (visibility === 'public' && status === 'rejected') ||
    editStatus === 'rejected'
  const editWaiting = editStatus === 'pending'
  const show = waiting || rejected || editWaiting

  useEffect(() => {
    if (!show) return
    let active = true
    Promise.all([import('@/lib/firebase'), import('firebase/firestore')])
      .then(async ([{ getFirebaseServices }, { doc, getDoc }]) => {
        const { db } = getFirebaseServices()
        const review = await getDoc(
          doc(db, 'safety_reviews', `${kind}_${id}`),
        ).catch(() => null)
        const data = review?.exists() ? review.data() : null
        if (active)
          setLoaded({
            state: data?.state,
            reasons: Array.isArray(data?.reasons) ? data.reasons : [],
          })
      })
      .catch(() => active && setLoaded({ reasons: [] }))
    return () => {
      active = false
    }
  }, [show, kind, id, status, editStatus])

  if (!show || !loaded) return null
  if (rejected && loaded.state === 'rejected')
    return (
      <Note tone="rose" title="Not approved">
        <p>
          The automatic review found a problem. Change these and submit again.
        </p>
        <ul className="mt-2 space-y-2">
          {loaded.reasons.map((reason, index) => (
            <li key={index} className="rounded-2xl bg-surface-2 p-3">
              {reason.quote && (
                <code className="block break-words text-xs text-fg">
                  “{reason.quote}”
                </code>
              )}
              <p className="mt-1">{reason.why}</p>
              {reason.fix && (
                <p className="mt-1 text-fg-muted">To fix: {reason.fix}</p>
              )}
            </li>
          ))}
        </ul>
        {editTo && (
          <Link to={editTo} className={`${smallButton} mt-3 inline-flex`}>
            Edit and resubmit
          </Link>
        )}
      </Note>
    )
  if (waiting || editWaiting)
    return (
      <Note tone="amber" title="Under review">
        An automatic review reads new public items within about 15 minutes. If
        it passes, the item goes live within the hour. If not, you will see why
        here.
      </Note>
    )
  return null
}

function Note({
  tone,
  title,
  children,
}: {
  tone: 'amber' | 'rose'
  title: string
  children: React.ReactNode
}) {
  return (
    <div
      role="status"
      className={`mt-3 rounded-2xl p-4 text-sm ${tone === 'rose' ? 'bg-danger-text/10' : 'bg-lemon/20'}`}
    >
      <p className="font-semibold text-fg">{title}</p>
      <div className="mt-1 text-fg-muted">{children}</div>
    </div>
  )
}
