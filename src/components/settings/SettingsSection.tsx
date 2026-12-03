import type { ReactNode } from 'react'

/** A titled block on the Settings page. */
export function SettingsSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-lg text-fg text-2xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}
