import type { ReactNode } from 'react'
import { cn } from '../ui'

/** The home page column: 1200px wide, 40px side padding (20px on a phone). */
export const homeWrap =
  'mx-auto box-border max-w-[1200px] px-5 min-[761px]:px-10'

/**
 * A home page section below the hero: 48px above and below (32px on a
 * phone), a mono eyebrow over a 32px heading, and an optional note beside it.
 */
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="eyebrow text-accent-fg">{eyebrow}</p>
          <h2
            id={id}
            className="text-[32px] leading-[1.15] font-semibold tracking-[-0.02em]"
          >
            {title}
          </h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

/** Three cards a row on wide screens, one on a phone. */
export const homeGrid =
  'grid grid-cols-1 gap-4 min-[761px]:grid-cols-2 min-[761px]:gap-8 lg:grid-cols-3'
