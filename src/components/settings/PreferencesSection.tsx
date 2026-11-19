import { useEffect, useState } from 'react'
import { primaryButton } from '@/components/studio/parts'
import type { UserPreferences } from '@/services/preferences'

type LoadState =
  | { state: 'loading' }
  | { state: 'ready'; prefs: UserPreferences }
  | { state: 'error'; message: string }

export function PreferencesSection() {
  const [load, setLoad] = useState<LoadState>({ state: 'loading' })
  const [workRole, setWorkRole] = useState('')
  const [goals, setGoals] = useState<Set<string>>(new Set())
  const [aiApps, setAiApps] = useState<Set<string>>(new Set())
  const [helpTopics, setHelpTopics] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [saved, setSavedStatus] = useState(false)

  useEffect(() => {
    let active = true
    import('@/services/preferences')
      .then(({ getPreferences }) => getPreferences())
      .then((prefs) => {
        if (!active) return
        const p = prefs ?? {}
        setWorkRole(p.work_role ?? '')
        setGoals(new Set(p.goals ?? []))
        setAiApps(new Set(p.ai_apps ?? []))
        setHelpTopics(new Set(p.help_topics ?? []))
        setLoad({ state: 'ready', prefs: p })
      })
      .catch(
        () =>
          active && setLoad({ state: 'error', message: 'Could not load your answers.' }),
      )
    return () => {
      active = false
    }
  }, [])

  function toggle(set: Set<string>, setSet: (s: Set<string>) => void, v: string) {
    const next = new Set(set)
    if (next.has(v)) next.delete(v)
    else next.add(v)
    setSet(next)
  }

  async function onSave() {
    if (saving) return
    setSaving(true)
    setSavedStatus(false)
    try {
      const { savePreferences } = await import('@/services/preferences')
      await savePreferences({
        ...(workRole ? { work_role: workRole } : {}),
        ...(goals.size > 0 ? { goals: [...goals] } : {}),
        ...(aiApps.size > 0 ? { ai_apps: [...aiApps] } : {}),
        ...(helpTopics.size > 0 ? { help_topics: [...helpTopics] } : {}),
      })
      setSavedStatus(true)
      window.dispatchEvent(new CustomEvent('preferences-updated'))
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  if (load.state === 'loading')
    return (
      <p aria-busy="true" className="text-sm text-slate-500">
        Loading…
      </p>
    )
  if (load.state === 'error')
    return (
      <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
        {load.message}
      </p>
    )

  function OptionBtn({
    value,
    selected,
    onClick,
  }: {
    value: string
    selected: boolean
    onClick: () => void
  }) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={[
          'rounded-lg border px-3 py-1.5 text-sm transition',
          selected
            ? 'border-teal-500 bg-teal-500/10 text-teal-700 dark:border-teal-400 dark:bg-teal-400/10 dark:text-teal-300'
            : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/5',
        ].join(' ')}
      >
        {value}
      </button>
    )
  }

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-900 dark:text-white">
          What kind of work do you do?
        </legend>
        <div className="flex flex-wrap gap-2">
          {[
            'Software',
            'Data or finance',
            'Research or academia',
            'Writing, marketing, or creative',
            'Operations or business',
            'Student',
            'Other',
          ].map((opt) => (
            <OptionBtn
              key={opt}
              value={opt}
              selected={workRole === opt}
              onClick={() => setWorkRole(workRole === opt ? '' : opt)}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-900 dark:text-white">
          What do you want AgentLemon for?
        </legend>
        <div className="flex flex-wrap gap-2">
          {[
            'Find agents and skills to use',
            'Share my own',
            'Use my own skills in all my AI apps',
            'Just looking',
            'Other',
          ].map((opt) => (
            <OptionBtn
              key={opt}
              value={opt}
              selected={goals.has(opt)}
              onClick={() => toggle(goals, setGoals, opt)}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-900 dark:text-white">
          Which AI apps do you use?
        </legend>
        <div className="flex flex-wrap gap-2">
          {['Claude', 'ChatGPT', 'Gemini', 'Cursor', 'Codex', 'Other'].map((opt) => (
            <OptionBtn
              key={opt}
              value={opt}
              selected={aiApps.has(opt)}
              onClick={() => toggle(aiApps, setAiApps, opt)}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-900 dark:text-white">
          What do you want help with?
        </legend>
        <div className="flex flex-wrap gap-2">
          {[
            'Coding',
            'Writing',
            'Research',
            'Data analysis',
            'DevOps',
            'Planning and operations',
            'Other',
          ].map((opt) => (
            <OptionBtn
              key={opt}
              value={opt}
              selected={helpTopics.has(opt)}
              onClick={() => toggle(helpTopics, setHelpTopics, opt)}
            />
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className={primaryButton}
        >
          {saving ? 'Saving…' : 'Save answers'}
        </button>
        {saved && (
          <p role="status" className="text-sm text-teal-700 dark:text-teal-300">
            Saved. Your suggestions will update.
          </p>
        )}
      </div>
    </div>
  )
}
