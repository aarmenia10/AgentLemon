import { useEffect, useState } from 'react'
import RequireAccount from '@/components/RequireAccount'
import { PageShell } from '@/components/PageShell'
import { AgentCard } from '@/components/AgentCard'
import { Link } from '@/router/Router'
import { computeSuggestions, type SuggestionsResult } from '@/lib/suggestions'
import type { AgentManifest } from '@/types/agent'
import type { SkillIndexEntry } from '@/types/skill'

export default function SuggestionsPage() {
  return (
    <RequireAccount
      title="Suggestions"
      purpose="Sign in to see agent and skill suggestions based on your answers."
      reason="Sign in to see your suggestions."
    >
      <PageShell title="Suggestions">
        <SuggestionsContent />
      </PageShell>
    </RequireAccount>
  )
}

type LoadState =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; result: SuggestionsResult }

function SuggestionsContent() {
  const [loadState, setLoadState] = useState<LoadState>({ state: 'loading' })

  useEffect(() => {
    let active = true
    async function fetchData() {
      try {
        const [{ getPreferences }, catalogRes, skillsRes] = await Promise.all([
          import('@/services/preferences'),
          fetch('/catalog.json'),
          fetch('/skills.json').catch(() => null),
        ])
        const [prefs, catalogData, skillsData] = await Promise.all([
          getPreferences(),
          catalogRes.json() as Promise<AgentManifest[]>,
          skillsRes ? skillsRes.json().catch(() => ({ skills: [] })) : Promise.resolve({ skills: [] }),
        ])
        if (!active) return
        const result = computeSuggestions(
          prefs ?? {},
          catalogData,
          (skillsData as { skills?: SkillIndexEntry[] }).skills ?? [],
        )
        setLoadState({ state: 'ready', result })
      } catch {
        if (!active) return
        setLoadState({ state: 'error', message: 'Could not load suggestions.' })
      }
    }
    void fetchData()
    return () => {
      active = false
    }
  }, [])

  if (loadState.state === 'loading')
    return (
      <p aria-busy="true" className="mt-6 text-sm text-slate-500">
        Loading suggestions…
      </p>
    )
  if (loadState.state === 'error')
    return (
      <p role="alert" className="mt-6 text-sm text-rose-700 dark:text-rose-300">
        {loadState.message}
      </p>
    )

  const { result } = loadState
  return (
    <div className="mt-6 space-y-10">
      {result.few_matches && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          More will appear as people publish.{' '}
          <Link
            to="/settings#settings-preferences"
            className="underline hover:text-teal-600 dark:hover:text-teal-300"
          >
            Change your answers
          </Link>{' '}
          to see different suggestions.
        </p>
      )}
      {result.agents.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
            Suggested agents
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.agents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} onOpen={() => {}} />
            ))}
          </div>
        </section>
      )}
      {result.skills.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
            Suggested skills
          </h2>
          <ul className="space-y-3">
            {result.skills.map((skill) => (
              <li key={skill.id} className="glass rounded-xl px-4 py-3">
                <Link
                  to={`/skills/${skill.id}`}
                  className="font-medium text-teal-700 hover:underline dark:text-teal-300"
                >
                  {skill.name}
                </Link>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  {skill.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {result.agents.length === 0 && result.skills.length === 0 && (
        <p className="text-sm text-slate-500">
          No suggestions yet. More will appear as people publish.
        </p>
      )}
      <p className="text-sm text-slate-500">
        <Link
          to="/settings#settings-preferences"
          className="underline hover:text-teal-600 dark:hover:text-teal-300"
        >
          Change your answers
        </Link>{' '}
        to update these suggestions.
      </p>
    </div>
  )
}
