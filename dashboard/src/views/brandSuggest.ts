import type { SearchRow } from '../lib/api'

/** The name the brand searches card looks for when none is set: the domain's first label, without www. (the server's own rule) */
export const brandOf = (domain: string) => domain.toLowerCase().replace(/^www\./, '').split(/[.:/]/)[0]

const MIN_IMPRESSIONS = 3
const MAX_WORDS = 3
const MAX_SHOWN = 3

const tidy = (q: string) => q.toLowerCase().trim().replace(/\s+/g, ' ')
const squash = (q: string) => q.replace(/[\s.-]/g, '')

/**
 * Names people really search Google for the site by, from its Search Console queries: ones that hold the domain's name
 * (any spacing, "kalendar festash"), or short ones Google ranks the site first for and people click (navigational).
 * The most searched first, at most three, never the name already counted.
 */
export function brandSuggestions(rows: readonly SearchRow[] | null | undefined, domain: string, current: string): string[] {
  const label = squash(brandOf(domain))
  const now = squash(tidy(current) || label)
  const best = new Map<string, { name: string; impressions: number }>()
  for (const r of rows ?? []) {
    const name = tidy(r.key)
    const key = squash(name)
    if (!key || key === now || r.impressions < MIN_IMPRESSIONS || name.split(' ').length > MAX_WORDS) continue
    const holdsName = label.length >= 4 && (key.includes(label) || (key.length >= 4 && label.includes(key)))
    const navigational = r.position <= 1.5 && r.ctr >= 0.3
    if (!holdsName && !navigational) continue
    const had = best.get(key)
    if (!had || r.impressions > had.impressions) best.set(key, { name, impressions: r.impressions })
  }
  return [...best.values()]
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, MAX_SHOWN)
    .map((s) => s.name)
}
