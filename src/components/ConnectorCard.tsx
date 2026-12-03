import { Link2 } from 'lucide-react'
import { useId } from 'react'
import { MCP_CONNECTOR_URL } from '@/lib/mcpConfig'
import { ACCOUNT_RESOURCE } from '@/services/connectorConfig'
import { cn, CodeBlock } from './ui'

type Variant = 'install' | 'settings' | 'welcome'

const TITLES: Record<Variant, string> = {
  install: 'MCP Connector (AI Connection)',
  settings: 'Connect AgentLemon to your AI',
  welcome: 'MCP Connector (AI Connection)',
}

/**
 * The remote connector: one link, pasted into an AI app's connector settings.
 * Shown at the top of every agent's install tab, in Settings, and in the
 * one-time welcome step. Not on the home page (P2-14).
 */
export function ConnectorCard({ variant = 'settings' }: { variant?: Variant }) {
  const headingId = useId()
  const compact = variant !== 'settings'
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'rounded-2xl border border-line/55',
        compact ? 'bg-surface-2 p-4' : 'bg-surface p-5 sm:p-6',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent-fg">
          <Link2 className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="text-lg font-semibold tracking-normal">
            {TITLES[variant]}
          </h3>
          <p className="mt-1 text-sm text-fg-muted">
            Nothing to install. Works on phone, web, and desktop. It connects
            the whole registry, so your AI can search it and pick the right
            agent for each task.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <CodeBlock
          code={MCP_CONNECTOR_URL}
          title="Connection link"
          copyLabel="Copy Connection Link"
        />
      </div>
      {variant === 'install' && (
        <div className="mt-3">
          <CodeBlock
            code={ACCOUNT_RESOURCE}
            title="Connection link with account access"
            copyLabel="Copy Account Connection Link"
          />
        </div>
      )}

      <ol className="mt-4 space-y-1.5 text-sm text-fg-muted">
        <li>1. Open your AI app&apos;s settings and find Connectors.</li>
        <li>2. Choose to add a custom connector and paste the link.</li>
        <li>
          3. Then say:{' '}
          <span className="font-mono text-[13px] text-fg">
            Use AgentLemon to find an agent for &lt;your task&gt;.
          </span>
        </li>
      </ol>

      <p className="mt-3 text-xs text-fg-muted">
        Covers public agents. Custom connectors may need a paid plan in some AI
        apps.
        {variant === 'install' &&
          ' To pin just this one agent on a computer instead, use the options below.'}
      </p>
    </section>
  )
}
