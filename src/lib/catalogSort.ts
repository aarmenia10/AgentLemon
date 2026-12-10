export type CatalogSort = 'newest' | 'name'

export const CATALOG_SORT_OPTIONS: readonly {
  key: CatalogSort
  label: string
}[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'name', label: 'A to Z' },
]

type CatalogEntry = { id: string; name: string; stats: { updated_at: string } }

export const catalogComparators: Record<
  CatalogSort,
  (a: CatalogEntry, b: CatalogEntry) => number
> = {
  newest: (a, b) =>
    Date.parse(b.stats.updated_at) - Date.parse(a.stats.updated_at),
  name: (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
}
