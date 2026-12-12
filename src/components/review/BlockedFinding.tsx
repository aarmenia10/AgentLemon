import { useState } from 'react'
import { cn, eyebrowClass } from '@/components/ui'
import type { LintFinding } from '@/lib/safetyLinter'

/**
 * The red "Blocked finding" badge. It opens to say what was found and quote
 * the line, so an author is never left with a badge and no reason.
 */
export function BlockedFinding({
  findings,
}: {
  findings: readonly LintFinding[]
}) {
  const [open, setOpen] = useState(false)
  const blocks = findings.filter((f) => f.severity === 'block')
  if (blocks.length === 0) return null
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          'inline-flex items-center gap-1 text-danger-text underline underline-offset-2',
          eyebrowClass,
        )}
      >
        Blocked finding
      </button>
      {open && (
        <div className="basis-full rounded-2xl bg-surface-2 p-3 text-sm normal-case tracking-normal">
          <ul className="space-y-2">
            {blocks.slice(0, 5).map((f, index) => (
              <li key={index}>
                <p className="text-fg">{f.message}</p>
                {f.excerpt && (
                  <code className="mt-1 block break-words text-xs text-fg-muted">
                    “{f.excerpt}”
                  </code>
                )}
                <p className="mt-1 text-xs text-fg-muted">
                  In {f.path.replace(/\.content$/, '')}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
