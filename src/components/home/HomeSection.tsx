import type { ReactNode } from 'react'
import { cn } from '../ui'

/** The home page column: 1200px wide, 40px side padding (20px on a phone). */
export const homeWrap =
  'mx-auto box-border max-w-[1200px] px-5 min-[761px]:px-10'

export function HomeSectionHeading({
  id,
  title,
  eyebrow,
  eyebrowFirst = false,
}: {
  id: string
  title: string
  eyebrow: string
  /** The Explore panel keeps its label above the heading (owner, 2026-12-10). */
  eyebrowFirst?: boolean
}) {
  const label = <p className="eyebrow text-accent-fg">{eyebrow}</p>
  return (
    <div className="flex flex-col gap-2">
      {eyebrowFirst && label}
      <h2
        id={id}
        className="text-[32px] leading-[1.15] font-semibold tracking-[-0.02em]"
      >
        {title}
      </h2>
      {!eyebrowFirst && label}
    </div>
  )
}

/** A section below the hero, with an optional note beside the heading. */
export function HomeSection({
  id,
  eyebrow,
  title,
  aside,
  className,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  aside?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(homeWrap, 'py-8 min-[761px]:py-12', className)}
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-x-4 gap-y-0">
        <HomeSectionHeading id={id} title={title} eyebrow={eyebrow} />
        {aside}
      </div>
      {children}
    </section>
  )
}

/** Three cards a row on wide screens, one on a phone. */
export const homeGrid =
  'grid grid-cols-1 gap-4 min-[761px]:grid-cols-2 min-[761px]:gap-8 lg:grid-cols-3'
