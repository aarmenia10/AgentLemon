import { useEffect, useId, useRef, useState } from 'react'
import { Link } from '@/router/Router'
import {
  inputClass,
  primaryButton,
  secondaryButton,
} from '@/components/studio/parts'
import { parseNotPackaged, generatedSetup } from '@/lib/notPackaged'
import { redactLocations, requireShareable } from '@/lib/publishingPrivacy'

type Shareable = { visibility: string; id?: string }
type Review<T> = {
  item: T
  commit: (shared: T) => void
  upload?: (files: FileList) => void
  editUrl?: string
}

export function usePublishingReview<T extends Shareable>() {
  const [review, setReview] = useState<Review<T> | null>(null)
  function reviewBeforeSharing(
    item: T,
    commit: Review<T>['commit'],
    options?: Pick<Review<T>, 'upload' | 'editUrl'>,
  ) {
    if (item.visibility !== 'private') {
      const preview = redactLocations(item)
      if (
        preview.removals.length ||
        preview.entries.length ||
        preview.warnings.length
      ) {
        setReview({ item, commit, ...options })
        return
      }
    }
    commit(item)
  }
  return {
    reviewBeforeSharing,
    publishingReview: review && (
      <PublishingReview
        {...review}
        onCancel={() => setReview(null)}
        onConfirm={(shared) => {
          setReview(null)
          review.commit(shared)
        }}
      />
    ),
  }
}

function PublishingReview<T extends Shareable>({
  item,
  upload,
  editUrl,
  onCancel,
  onConfirm,
}: Pick<Review<T>, 'item' | 'upload' | 'editUrl'> & {
  onCancel: () => void
  onConfirm: (shared: T) => void
}) {
  const [setup, setSetup] = useState<string>()
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const preview = redactLocations(item, setup)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={onCancel}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-auto rounded-3xl border border-line bg-surface p-5 text-fg backdrop:bg-page/80 sm:p-7"
    >
      <div className="space-y-4">
        <h2 id={title} className="text-xl font-semibold">
          What will be removed
        </h2>
        {preview.removals.length ? (
          <ul className="list-disc space-y-2 pl-5 text-sm">
            {preview.removals.map(({ original, replacement }) => (
              <li key={original} className="break-words">
                <code>{original}</code> → {replacement}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">
            There are no personal locations or names to remove.
          </p>
        )}
        {preview.warnings.map((warning) => (
          <p role="alert" key={warning}>
            {warning}
          </p>
        ))}
        {preview.entries.length > 0 && (
          <>
            <div className="space-y-2 text-sm">
              <h3 className="font-semibold">Upload missing files</h3>
              <p>
                Use text or Markdown. For a Word document or PDF, supply a
                Markdown description of its layout and a short example excerpt.
              </p>
              {upload ? (
                <input
                  aria-label="Upload missing files"
                  type="file"
                  multiple
                  accept=".txt,.md,.markdown"
                  className="w-full text-sm"
                  onChange={(event) => {
                    if (!event.target.files?.length) return
                    upload(event.target.files)
                    onCancel()
                  }}
                />
              ) : editUrl ? (
                <Link
                  to={editUrl}
                  className={secondaryButton}
                  onClick={onCancel}
                >
                  Open upload form
                </Link>
              ) : (
                <p>Put the reference text in the item’s instructions.</p>
              )}
            </div>
            <label className="block space-y-2">
              <span className="block text-sm font-semibold">
                Setup for people who use this item
              </span>
              <span className="block text-sm text-fg-muted">
                Edit these steps to tell people what to supply before they
                start.
              </span>
              <textarea
                rows={5}
                className={inputClass()}
                value={setup ?? generatedSetup(preview.entries)}
                onChange={(event) => setSetup(event.target.value)}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={primaryButton}
            disabled={
              !!preview.warnings.length ||
              (!!preview.entries.length && setup !== undefined && !setup.trim())
            }
            onClick={() => {
              try {
                requireShareable(preview.item)
                onConfirm(preview.item)
              } catch (error) {
                setError(
                  error instanceof Error
                    ? error.message
                    : 'Review the changes before sharing.',
                )
              }
            }}
          >
            {item.visibility === 'friends'
              ? 'Confirm and share with friends'
              : 'Confirm and submit for review'}
          </button>
          <button type="button" className={secondaryButton} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function ItemNeeds({
  item,
  privateOwner = false,
}: {
  item: unknown
  privateOwner?: boolean
}) {
  const { entries } = parseNotPackaged(item)
  if (!entries.length) return null
  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-5 text-sm text-fg">
      <h3 className="text-base font-semibold">
        {privateOwner ? 'Not packaged' : 'Needs from you'}
      </h3>
      <ul className="space-y-3">
        {entries.map((entry, index) => (
          <li key={index} className="space-y-1 break-words">
            <p className="font-semibold">{entry.file_or_context}</p>
            <p>{entry.what_it_is}</p>
            {privateOwner && (
              <p className="text-fg-muted">{entry.why_not_packaged}</p>
            )}
            {privateOwner && entry.where_it_lives && (
              <p>
                <span className="font-medium">Where it lives</span> ·{' '}
                {entry.where_it_lives}
              </p>
            )}
            <p>{entry.if_missing}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NeedsFilesBadge({ item }: { item: unknown }) {
  return (
    parseNotPackaged(item).entries.length > 0 && (
      <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-fg-muted">
        Needs files
      </span>
    )
  )
}
