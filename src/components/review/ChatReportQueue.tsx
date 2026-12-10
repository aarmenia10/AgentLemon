import { useEffect, useRef, useState } from 'react'
import {
  MessageActionDialog,
  MESSAGE_ACTION_LABELS,
  type MessageAction,
} from '@/components/chat/MessageActionDialog'
import { secondaryButton, textLink } from '@/components/studio/parts'
import { CHAT_REPORT_REASONS } from '@/lib/chat'
import { Link } from '@/router/Router'
import {
  dismissChatReport,
  listChatReports,
  type ChatCursor,
  type ChatReport,
} from '@/services/chat'

const reportKey = (report: ChatReport) =>
  `${report.roomId}/${report.messageId}/${report.reporterUid}`

export function ChatReportQueue({ uid }: { uid: string }) {
  const [reports, setReports] = useState<ChatReport[] | null>(null)
  const [cursor, setCursor] = useState<ChatCursor | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [action, setAction] = useState<{
    type: MessageAction
    report: ChatReport
  } | null>(null)
  const refresh = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let active = true
    listChatReports()
      .then(({ reports, cursor }) => {
        if (active) {
          setReports(reports)
          setCursor(cursor)
        }
      })
      .catch(() => {
        if (active) {
          setReports([])
          setError('Could not load chat reports. Try refreshing the queue.')
        }
      })
    return () => {
      active = false
    }
  }, [])

  async function load(after?: ChatCursor) {
    setError('')
    setBusy(true)
    try {
      const page = await listChatReports(after)
      setReports((current) =>
        after ? [...(current ?? []), ...page.reports] : page.reports,
      )
      setCursor(page.cursor)
    } catch {
      setError('Could not load chat reports. Try refreshing the queue.')
    } finally {
      setBusy(false)
    }
  }

  async function dismiss(report: ChatReport) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await dismissChatReport(report)
      setReports(
        (current) =>
          current?.filter((row) => reportKey(row) !== reportKey(report)) ?? [],
      )
      setNotice('Report dismissed.')
      requestAnimationFrame(() => refresh.current?.focus())
    } catch {
      setError('Could not dismiss this report. Try refreshing the queue.')
    } finally {
      setBusy(false)
    }
  }

  function actionDone(note: string) {
    if (action?.type === 'delete') {
      const { roomId, messageId } = action.report
      setReports(
        (current) =>
          current?.map((report) =>
            report.roomId === roomId &&
            report.messageId === messageId &&
            report.message
              ? {
                  ...report,
                  message: {
                    ...report.message,
                    deleted: true,
                    text: '',
                    items: [],
                  },
                }
              : report,
          ) ?? [],
      )
      requestAnimationFrame(() => refresh.current?.focus())
    }
    setNotice(note)
    setAction(null)
  }

  return (
    <section aria-labelledby="chat-reports-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="chat-reports-heading" className="text-xl font-semibold">
          Reported messages
        </h2>
        <button
          type="button"
          className={secondaryButton}
          ref={refresh}
          onClick={() => void load()}
          disabled={busy || reports === null}
        >
          Refresh queue
        </button>
      </div>
      {error && (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {reports === null ? (
        <p role="status">Loading reports…</p>
      ) : reports.length === 0 && !error && !cursor ? (
        <p>No open reports.</p>
      ) : (
        <ul className="space-y-2">
          {reports.map((report) => (
            <li
              key={reportKey(report)}
              className="space-y-2 rounded-xl border border-line bg-surface p-3.5 [overflow-wrap:anywhere]"
            >
              <div className="flex flex-wrap items-baseline gap-x-2">
                <p className="font-semibold">
                  {CHAT_REPORT_REASONS[report.reason]}
                </p>
                <Link to={`/rooms/${report.roomId}`} className={textLink}>
                  /{report.roomId}
                </Link>
                <time
                  dateTime={report.created_at.toDate().toISOString()}
                  className="text-xs text-fg-muted"
                >
                  {report.created_at.toDate().toLocaleString()}
                </time>
              </div>
              {report.note && (
                <p className="whitespace-pre-wrap">{report.note}</p>
              )}
              {report.message ? (
                <blockquote className="rounded-lg bg-surface-2 px-3 py-2">
                  <p className="text-xs font-semibold text-fg-muted">
                    @{report.message.author_handle}
                  </p>
                  <p className="whitespace-pre-wrap">
                    {report.message.deleted
                      ? 'Message deleted.'
                      : report.message.text}
                  </p>
                </blockquote>
              ) : (
                <p>Message unavailable.</p>
              )}
              <div className="flex flex-wrap gap-2">
                {report.message &&
                  (['delete', 'mute', 'ban'] as const).map(
                    (type) =>
                      (type !== 'delete' || !report.message?.deleted) && (
                        <button
                          type="button"
                          key={type}
                          className={secondaryButton}
                          disabled={busy}
                          onClick={() => {
                            setNotice('')
                            setAction({ report, type })
                          }}
                        >
                          {MESSAGE_ACTION_LABELS[type]}
                        </button>
                      ),
                  )}
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={busy}
                  onClick={() => void dismiss(report)}
                >
                  Dismiss
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {cursor && (
        <button
          type="button"
          className={secondaryButton}
          disabled={busy}
          onClick={() => void load(cursor)}
        >
          Load more reports
        </button>
      )}
      {action?.report.message && (
        <MessageActionDialog
          action={action.type}
          roomId={action.report.roomId}
          message={action.report.message}
          uid={uid}
          close={() => setAction(null)}
          done={actionDone}
        />
      )}
    </section>
  )
}
