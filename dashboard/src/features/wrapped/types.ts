// What the server tells of a site's year (api/wrapped.go), and the one call that reads it.
import { call, type MilestoneKind } from '../../lib/api'

export type TitleId = 'fast_grower' | 'global_reach' | 'search_favorite' | 'steady_builder'
/** The titles, in the order the rules try them. */
export const TITLES: TitleId[] = ['fast_grower', 'global_reach', 'search_favorite', 'steady_builder']

export interface Wrapped {
  year: number
  available: boolean
  /** The first day with people, YYYY-MM-DD. */
  start?: string
  people: number
  growth?: { factor: number; since: string }
  best_day?: { day: string; people: number }
  /** People on each day, January 1 on. */
  series: number[]
  source?: string
  country?: string
  title?: TitleId
  milestones: { kind: MilestoneKind; step: string; value: number; currency?: string; day: string }[]
  /** The site leaves trckable's name off its pictures. */
  hide_brand: boolean
}

const reads = new Map<string, Promise<Wrapped>>()

/** The year of a site, read once while the page is open: the header asks, and so does the story. */
export function readWrapped(site: string, year: number): Promise<Wrapped> {
  const key = `${site}/${year}`
  let p = reads.get(key)
  if (!p) {
    p = call<Wrapped>('GET', `/sites/${encodeURIComponent(site)}/wrapped?year=${year}`)
    p.catch(() => reads.delete(key))
    reads.set(key, p)
  }
  return p
}
