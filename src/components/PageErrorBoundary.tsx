import { Component, type ErrorInfo, type ReactNode } from 'react'
import { isChunkLoadError, reloadForNewVersion } from '@/lib/chunkReload'
import { PageHold } from './PageShell'
import { cn, primaryButtonClass } from './ui'

interface State {
  error: unknown
  /** Set once componentDidCatch has chosen between a reload and the card. */
  showCard: boolean
}

/**
 * Catches a page that fails to load or render, so the app shows a way out
 * instead of a blank screen. A page file that is gone after a deploy reloads
 * the tab once, which picks up the new version without the visitor noticing.
 * Key it by route so the next navigation starts clean.
 */
export class PageErrorBoundary extends Component<
  { children: ReactNode },
  State
> {
  state: State = { error: null, showCard: false }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error, showCard: false }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (isChunkLoadError(error) && reloadForNewVersion()) return
    console.error(error, info.componentStack)
    this.setState({ showCard: true })
  }

  render() {
    if (!this.state.error) return this.props.children
    // Hold the empty page until the choice is made, and while a reload starts.
    return this.state.showCard ? <PageLoadFailed /> : <PageHold />
  }
}

export function PageLoadFailed() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <div role="alert" className="glass rounded-2xl p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          This page did not load
        </h1>
        <p className="mt-3 text-sm text-fg-muted">
          AgentLemon may have just been updated, or the connection dropped.
          Reloading usually fixes it.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={cn(primaryButtonClass, 'mt-6')}
        >
          Reload
        </button>
      </div>
    </main>
  )
}
