import { useState } from 'react'
import { secondaryButton, textLink } from '@/components/studio/parts'
import { Link } from '@/router/Router'

/**
 * Settings disclosure for the stacks activity log (docs/STACKS.md section
 * 6): what is logged, who can see it, and a button that clears it.
 */
export function StacksActivity() {
  const [status, setStatus] = useState<
    'idle' | 'clearing' | 'cleared' | 'error'
  >('idle')
  const [message, setMessage] = useState('')

  async function clear() {
    if (status === 'clearing') return
    setStatus('clearing')
    try {
      const { stackStore } = await import('@/services/stackStore')
      await (await stackStore()).clearActivity()
      setStatus('cleared')
      setMessage('Activity cleared. The map starts fresh.')
    } catch {
      setStatus('error')
      setMessage('The activity could not be cleared. Try again.')
    }
  }

  return (
    <div className="space-y-3 text-sm text-fg">
      <p>
        Once you set up{' '}
        <Link to="/stacks" className={textLink}>
          stacks
        </Link>
        , AgentLemon keeps a private log of what happens to your own items:
        which AI loaded which item, what was saved into which stack, and the
        moves you make. It holds the newest 300 events and feeds the map&apos;s
        live feed, metrics and timeline.
      </p>
      <p className="text-fg-muted">
        Only you can read it. Loads of public items are never logged, and
        nothing is logged before you set up stacks.
      </p>
      <button
        type="button"
        onClick={clear}
        aria-disabled={status === 'clearing' || undefined}
        className={secondaryButton}
      >
        {status === 'clearing' ? 'Clearing' : 'Clear activity'}
      </button>
      <p
        role={status === 'error' ? 'alert' : 'status'}
        className={status === 'error' ? 'text-danger-text' : 'text-fg-muted'}
      >
        {status === 'cleared' || status === 'error' ? message : ''}
      </p>
    </div>
  )
}
