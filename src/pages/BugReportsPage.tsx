import { useEffect, useState } from 'react'
import RequireAccount from '@/components/RequireAccount'
import { PageHold, PageShell } from '@/components/PageShell'
import { cn, primaryButtonClass, secondaryButtonClass } from '@/components/ui'
import {
  deleteBugReport,
  updateBugReportStatus,
  watchBugReports,
  type BugReport,
  type BugReportStatus,
} from '@/services/bugReports'

const statuses: readonly { value: BugReportStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'seen', label: 'Seen' },
  { value: 'fixed', label: 'Fixed' },
  { value: 'wontfix', label: "Won't fix" },
]

export default function BugReportsPage() {
  return (
    <RequireAccount
      title="Bug reports"
      purpose="This private inbox is for administrators."
      reason="Sign in to open the bug report inbox."
    >
      <AdminInbox />
    </RequireAccount>
  )
}

type Access = 'checking' | 'admin' | 'not-admin' | 'error'

function AdminInbox() {
  const [access, setAccess] = useState<Access>('checking')
  useEffect(() => {
    let active = true
    import('@/services/agents')
      .then(({ isCurrentUserAdmin }) => isCurrentUserAdmin())
      .then((admin) => active && setAccess(admin ? 'admin' : 'not-admin'))
      .catch(() => active && setAccess('error'))
    return () => {
      active = false
    }
  }, [])

  if (access === 'checking') return <PageHold />
  if (access === 'not-admin')
    return (
      <PageShell title="Access denied">
        <p>This page is private.</p>
      </PageShell>
    )
  if (access === 'error')
    return (
      <PageShell title="Bug reports">
        <p role="alert">
          Could not check administrator access. Reload to try again.
        </p>
      </PageShell>
    )
  return <Inbox />
}

function Inbox() {
  const [reports, setReports] = useState<BugReport[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<BugReportStatus | 'all'>('all')
  const [selected, setSelected] = useState('')

  useEffect(
    () =>
      watchBugReports(setReports, () => {
        setReports(null)
        setError('Could not load bug reports. Refresh to try again.')
      }),
    [],
  )

  const visible = (reports ?? []).filter(
    (report) => filter === 'all' || report.status === filter,
  )
  const current = reports?.find((report) => report.path === selected)

  return (
    <PageShell title="Bug reports">
      <p className="mb-4">
        Private admin inbox ·{' '}
        {reports?.filter((r) => r.status === 'new').length ?? '—'} new
      </p>
      {error && (
        <p role="alert" className="mb-3 text-danger-text">
          {error}
        </p>
      )}
      <div
        role="group"
        aria-label="Filter bug reports by status"
        className="flex flex-wrap gap-2"
      >
        {statuses.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              'min-h-10 rounded-full px-4 text-sm font-medium transition',
              filter === value
                ? 'bg-accent text-accent-ink'
                : 'bg-surface-2 text-fg-muted hover:text-fg',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {current && (
        <ReportDetails
          key={current.path}
          report={current}
          close={() => setSelected('')}
        />
      )}
      <div className="mt-5 space-y-2">
        {reports === null && !error && <p>Loading bug reports…</p>}
        {reports !== null && visible.length === 0 && (
          <p>No matching reports.</p>
        )}
        {visible.map((report) => (
          <button
            key={report.path}
            type="button"
            aria-expanded={selected === report.path}
            aria-controls={
              selected === report.path ? 'bug-report-details' : undefined
            }
            onClick={() =>
              setSelected((currentPath) =>
                currentPath === report.path ? '' : report.path,
              )
            }
            className="w-full rounded-xl border border-line/55 bg-surface p-4 text-left hover:bg-surface-2"
          >
            <span className="block font-semibold">
              {report.whatHappened.slice(0, 120)}
              {report.whatHappened.length > 120 ? '…' : ''}
            </span>
            <span className="text-sm text-fg-muted">
              {statusLabel(report.status)} · {formatDate(report.createdAt)}
            </span>
          </button>
        ))}
      </div>
    </PageShell>
  )
}

function ReportDetails({
  report,
  close,
}: {
  report: BugReport
  close: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function change(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch {
      setError('Could not save changes. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const fields: [string, string][] = [
    ['What happened', report.whatHappened],
    ['What you expected', report.whatExpected || 'Not supplied'],
    ['Contact email', report.contactEmail || 'Not supplied'],
    ['Page path', report.pagePath],
    ['Browser user agent', report.userAgent],
    ['Screen size', report.screenSize],
    ['Theme', report.theme],
    ['App build ID', report.buildId || 'Not available'],
    ['Status', statusLabel(report.status)],
    ['Created', formatDate(report.createdAt)],
  ]
  if (report.uid) fields.push(['User ID', report.uid])
  if (report.updatedAt) fields.push(['Updated', formatDate(report.updatedAt)])

  return (
    <section
      id="bug-report-details"
      aria-label="Bug report details"
      className="mt-5 space-y-4 rounded-xl border border-line/55 bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-normal">
          Report details
        </h2>
        <button
          type="button"
          onClick={close}
          className="underline underline-offset-2"
        >
          Close
        </button>
      </div>
      <dl className="space-y-3">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-semibold text-fg-muted">{label}</dt>
            <dd className="whitespace-pre-wrap break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={primaryButtonClass}
          disabled={busy || report.status === 'seen'}
          onClick={() =>
            void change(() => updateBugReportStatus(report.path, 'seen'))
          }
        >
          Mark seen
        </button>
        <button
          type="button"
          className={primaryButtonClass}
          disabled={busy || report.status === 'fixed'}
          onClick={() =>
            void change(() => updateBugReportStatus(report.path, 'fixed'))
          }
        >
          Mark fixed
        </button>
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={busy || report.status === 'wontfix'}
          onClick={() =>
            void change(() => updateBugReportStatus(report.path, 'wontfix'))
          }
        >
          Won't fix
        </button>
        <button
          type="button"
          className={cn(secondaryButtonClass, 'text-danger-text!')}
          disabled={busy}
          onClick={() => {
            if (window.confirm('Permanently delete this bug report?'))
              void change(async () => {
                await deleteBugReport(report.path)
                close()
              })
          }}
        >
          Delete
        </button>
      </div>
      {error && (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      )}
    </section>
  )
}

function formatDate(value: string) {
  return value ? new Date(value).toLocaleString() : 'Pending'
}

function statusLabel(status: BugReportStatus) {
  return status === 'wontfix'
    ? "Won't fix"
    : status[0].toUpperCase() + status.slice(1)
}
