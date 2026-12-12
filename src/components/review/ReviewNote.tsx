import { useEffect, useState } from 'react'
import { Link } from '@/router/Router'
import { smallButton } from '@/components/studio/parts'

type Reason = { quote: string; why: string; fix: string }
type Loaded = {
  state?: string
  reasons: Reason[]
}

/**
 * A small link under a rejected card that opens the reasons. The status itself
 * is the badge already on the card (Published, Under review, Not approved).
 * Reads only the author's own `safety_reviews` document.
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
  const [open, setOpen] = useState(false)
  const rejected =
    (visibility === 'public' && status === 'rejected') ||
    editStatus === 'rejected'
  const show = rejected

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

  if (!show || !loaded || loaded.reasons.length === 0) return null
  return (
    <div className="mt-2 text-sm">
      <button
        type="button"
        className="font-medium text-danger-text underline underline-offset-2"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide why' : 'Why was it not approved?'}
      </button>
      {open && (
        <div className="mt-2 rounded-2xl bg-surface-2 p-3">
          <ul className="space-y-2">
            {loaded.reasons.map((reason, index) => (
              <li key={index}>
                {reason.quote && (
                  <code className="block break-words text-xs text-fg">
                    “{reason.quote}”
                  </code>
                )}
                <p className="mt-1 text-fg-muted">{reason.why}</p>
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
        </div>
      )}
    </div>
  )
}
