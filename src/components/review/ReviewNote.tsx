import { useEffect, useState } from 'react'

type Reason = { quote: string; why: string; fix: string }
type Loaded = {
  state?: string
  reasons: Reason[]
  held: boolean
}

/**
 * What the automatic review said about an item the author made public: still
 * waiting, with a person, or why it was not approved. Reads only the author's
 * own `safety_reviews` and `moderation_holds` documents.
 */
export function ReviewNote({
  kind,
  id,
  visibility,
  status,
  editStatus,
}: {
  kind: 'agent' | 'skill' | 'council'
  id: string
  visibility: string
  status: string
  /** Review status of a pending change to an item that is already live. */
  editStatus?: string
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
        const [review, hold] = await Promise.all([
          getDoc(doc(db, 'safety_reviews', `${kind}_${id}`)).catch(() => null),
          getDoc(doc(db, 'moderation_holds', `${kind}_${id}`)).catch(
            () => null,
          ),
        ])
        const data = review?.exists() ? review.data() : null
        if (active)
          setLoaded({
            state: data?.state,
            reasons: Array.isArray(data?.reasons) ? data.reasons : [],
            held: !!hold?.exists(),
          })
      })
      .catch(() => active && setLoaded({ reasons: [], held: false }))
    return () => {
      active = false
    }
  }, [show, kind, id, status, editStatus])

  if (!show || !loaded) return null
  if (loaded.held && waiting)
    return (
      <Note tone="amber" title="Hidden after reports">
        People reported this item, so it is hidden until an admin looks at it.
        You do not need to do anything.
      </Note>
    )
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
      </Note>
    )
  if (loaded.state === 'unsure')
    return (
      <Note tone="amber" title="With a person">
        The automatic review could not decide, so a person will read it. You do
        not need to do anything.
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
