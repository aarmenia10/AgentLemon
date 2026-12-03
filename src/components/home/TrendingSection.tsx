import { TRENDING_COUNT, type HomeItem } from '@/lib/homeFeed'
import { HomeCard } from './HomeCard'
import { HomeSection, homeGrid } from './HomeSection'

interface TrendingSectionProps {
  /** Null while the public files load. Empty: nothing to show, no section. */
  items: HomeItem[] | null
}

/** The most liked items across agents, skills, and councils. */
export function TrendingSection({ items }: TrendingSectionProps) {
  if (items && items.length === 0) return null
  return (
    <HomeSection
      id="home-trending"
      eyebrow="Right now"
      title="Trending"
      className="min-[761px]:pb-24"
    >
      {items === null ? (
        <div aria-busy="true" className={homeGrid}>
          {Array.from({ length: TRENDING_COUNT }, (_, i) => (
            <div
              key={i}
              className="h-[220px] animate-pulse rounded-[32px] border border-line/55 bg-surface"
            />
          ))}
        </div>
      ) : (
        <ul className={homeGrid}>
          {items.map((item) => (
            <li key={`${item.kind}:${item.id}`}>
              <HomeCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </HomeSection>
  )
}
