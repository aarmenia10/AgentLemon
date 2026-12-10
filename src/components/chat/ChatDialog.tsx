import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function ChatDialog({
  title,
  close,
  busy,
  children,
}: {
  title: string
  close: () => void
  busy?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) close()
      }}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-sm text-fg shadow-lift backdrop:bg-page/75 sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <h2 id={titleId} className="break-words text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close dialog"
          disabled={busy}
          onClick={close}
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-surface-2"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
