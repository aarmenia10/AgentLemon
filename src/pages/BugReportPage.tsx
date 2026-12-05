import { PageShell } from '@/components/PageShell'
import { BugReportForm } from '@/components/bugReports/BugReportForm'

export default function BugReportPage() {
  return (
    <PageShell title="Report a bug">
      <p className="mb-5">
        Tell us what went wrong. You can send a report without signing in.
      </p>
      <BugReportForm />
    </PageShell>
  )
}
