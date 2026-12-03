import { displayAuthorHandle } from '@/lib/authorBranding'
import { TerminalSquare, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { buildInstallSnippet, MCP_CLIENTS, MCP_SERVER_PACKAGE, type McpClient } from '@/lib/mcpConfig'
import type { AgentManifest } from '@/types/agent'
import { ConnectorCard } from '../ConnectorCard'
import { cn, CodeBlock } from '../ui'

/** Tab 4: generates the exact config for the chosen MCP client. */
export function InstallPanel({ agent }: { agent: AgentManifest }) {
  const [clientId, setClientId] = useState<McpClient>('claude_desktop')
  const client = MCP_CLIENTS.find((c) => c.id === clientId)!
  const snippet = buildInstallSnippet(agent, clientId)
  const externalTools = agent.tools_required.filter((tool) => tool.type === 'mcp_tool')

  return (
    <div className="space-y-5">
      {!agent.author.verified && (
        // README 7.5. A Verified author gets no notice here at all: the badge
        // confirms identity and says nothing about the agent's safety.
        <div
          role="note"
          className="rounded-xl border border-line warning-tint p-3 text-sm"
        >
          <p className="flex items-center gap-1.5 font-medium">
            <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
            Author not confirmed
          </p>
          <p className="mt-1 leading-relaxed">
            The registry has not confirmed who @{displayAuthorHandle(agent.author.handle)} is. Read
            the agent instructions in Agent Details before you use this agent.
          </p>
        </div>
      )}

      <ConnectorCard variant="install" />

      <p className="text-sm font-medium text-fg">
        Or install just this agent on a computer
      </p>

      <div
        role="radiogroup"
        aria-label="MCP client"
        className="flex rounded-xl bg-surface-2 p-1"
      >
        {MCP_CLIENTS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={clientId === id}
            onClick={() => setClientId(id)}
            className={cn(
              'h-9 flex-1 rounded-lg px-3 text-sm font-medium transition',
              clientId === id
                ? 'bg-accent text-accent-ink'
                : 'text-fg-muted hover:text-fg',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <ol className="space-y-4 text-sm text-fg-muted">
        <li className="flex gap-3">
          <Step n={1} />
          <div className="min-w-0 flex-1">
            {client.configFile ? (
              <>
                <p>
                  Open <code className="font-mono text-fg">{client.configFile}</code>:
                </p>
                <dl className="mt-2 space-y-1">
                  {client.locations.map(({ os, path }) => (
                    <div key={os} className="flex gap-2 text-xs">
                      <dt className="w-16 shrink-0 text-fg-muted">{os}</dt>
                      <dd className="min-w-0 break-all font-mono">{path}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p>Open a terminal in the project where you want this agent.</p>
            )}
          </div>
        </li>

        <li className="flex gap-3">
          <Step n={2} />
          <div className="min-w-0 flex-1 space-y-2">
            <p>
              {client.configFile
                ? 'Paste this in. If the file already has an mcpServers block, add the inner entry to it.'
                : 'Run the command for your system.'}
            </p>
            {client.configFile ? (
              <CodeBlock
                code={snippet}
                copyLabel="Copy config"
                title={client.configFile}
              />
            ) : (
              <>
                <CodeBlock
                  code={snippet}
                  copyLabel="Copy command"
                  title={<ShellTitle label="macOS, Linux, or WSL" />}
                />
                <CodeBlock
                  code={buildInstallSnippet(agent, clientId, 'windows')}
                  copyLabel="Copy command"
                  title={<ShellTitle label="Windows (PowerShell or Command Prompt)" />}
                />
              </>
            )}
          </div>
        </li>

        <li className="flex gap-3">
          <Step n={3} />
          <p className="flex-1">
            {client.configFile ? `Restart ${client.label}. ` : ''}
            <strong className="font-medium text-fg">{agent.name}</strong>{' '}
            appears as an MCP server and runs on your existing subscription.
          </p>
        </li>
      </ol>

      <div className="rounded-xl border border-line p-3 text-sm text-fg-muted">
        <p className="font-medium text-fg">Then ask for it by name</p>
        <p className="mt-1">
          Your AI uses this agent when you tell it to. To have it search the whole registry and
          pick the best fit for a task, say:
        </p>
        <p className="code-block mt-2 px-3 py-2">
          Use AgentLemon to find an agent for &lt;your task&gt;.
        </p>
      </div>

      {externalTools.length > 0 && (
        <p className="rounded-xl border border-line warning-tint p-3 text-sm">
          This agent also calls {externalTools.length} companion MCP{' '}
          {externalTools.length === 1 ? 'tool' : 'tools'}. Install the servers listed under Tools
          &amp; MCP, or those steps will fail.
        </p>
      )}

      <p className="text-xs text-fg-muted">
        Requires Node.js 22 or newer. <code className="font-mono">{MCP_SERVER_PACKAGE}</code> fetches
        the manifest pinned at v{agent.version}; your prompts never pass through AgentLemon.
      </p>
    </div>
  )
}

function ShellTitle({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <TerminalSquare className="size-3.5" /> {label}
    </span>
  )
}

function Step({ n }: { n: number }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-accent-fg">
      {n}
    </span>
  )
}
