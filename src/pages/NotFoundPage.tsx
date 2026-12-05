import { PageShell } from '@/components/PageShell'
import { Link } from '@/router/Router'

export default function NotFoundPage() {
  return (
    <PageShell title="Page not found">
      <p>
        Nothing lives at this address.{' '}
        <Link
          to="/agents"
          className="font-medium text-accent-fg underline underline-offset-2"
        >
          Browse agents
        </Link>
      </p>
    </PageShell>
  )
}
