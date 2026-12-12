import { useEffect, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { skillRepository } from '@/lib/skillRepository'
import { SCRIPT_NOTICE } from './parts'

/** True when the public skill has at least one script file. */
export function hasScripts(files: readonly { kind: string }[]): boolean {
  return files.some((file) => file.kind === 'script')
}

/** Whether a public skill (by id) contains scripts, read from the catalog index. */
export function useSkillHasScripts(id: string | undefined): boolean {
  const [scripts, setScripts] = useState(false)
  useEffect(() => {
    if (!id) return
    let active = true
    skillRepository
      .listSkills()
      .then((result) => {
        if (!active || result.state === 'error') return
        const entry = result.skills.find((skill) => skill.id === id)
        setScripts(entry ? hasScripts(entry.files) : false)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [id])
  return scripts
}

/** The calm notice shown wherever a skill with scripts can be saved or added. */
export function ScriptNotice({ compact = false }: { compact?: boolean }) {
  return (
    <p
      role="note"
      className={`flex gap-2 rounded-xl bg-surface-2 px-3 py-2 text-fg-muted ${compact ? 'text-xs' : 'text-sm'}`}
    >
      <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{SCRIPT_NOTICE}</span>
    </p>
  )
}
