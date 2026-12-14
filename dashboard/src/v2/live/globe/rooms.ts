// The Rooms and the Activity of the globe view, apart from React so they can be tested. A room is a page somebody is on
// right now (the empty pages are not listed); the activity is what just happened, newest first, kept across polls.
import { IDLE_MS, type Row } from '../../../features/live/model'

export interface Room {
  path: string
  rows: Row[]
}

/** The page a visitor is on: their newest page; a goal row has the page it happened on, else the root. */
export const pathOf = (r: Row): string => r.path || '/'

/** One room per page with somebody on it: the busiest first, then by path; the people newest first. */
export function roomsOf(rows: readonly Row[]): Room[] {
  const by = new Map<string, Row[]>()
  for (const r of rows) {
    const p = pathOf(r)
    const at = by.get(p)
    if (at) at.push(r)
    else by.set(p, [r])
  }
  return [...by]
    .map(([path, list]) => ({ path, rows: list.sort((a, b) => b.last - a.last) }))
    .sort((a, b) => b.rows.length - a.rows.length || a.path.localeCompare(b.path))
}

export type Did = { t: 'view'; path: string } | { t: 'goal'; name: string } | { t: 'left'; path: string }

export interface Card {
  id: string
  key: string
  visitor?: string
  country?: string
  city?: string
  /** First seen today (the server says so only when it knows). */
  fresh?: boolean
  /** When it happened, unix ms. */
  at: number
  did: Did
}

export interface Seen {
  ts: number
  last: number
  path: string
  card: Omit<Card, 'id' | 'at' | 'did'>
}

export interface Activity {
  cards: Card[]
  seen: Map<string, Seen>
}

/** The most cards kept. */
export const CARDS = 10

export const emptyActivity = (): Activity => ({ cards: [], seen: new Map() })

const who = (r: Row) => ({ key: r.key, visitor: r.visitor, country: r.country, city: r.city, fresh: r.new })

/**
 * The activity after this look at the people on the site. A page or goal the visitor did not have before is a card; a
 * visitor who is no longer on the list went idle (IDLE_MS) and leaves a card too. The first look only fills the list with
 * what is there, newest first. Returns the same object when nothing changed.
 */
export function stepActivity(prev: Activity, rows: readonly Row[], clock: number, first = prev.seen.size === 0 && prev.cards.length === 0): Activity {
  const seen = new Map<string, Seen>()
  const fresh: Card[] = []
  const listed = new Set<string>()
  // Oldest first, so that the newest card ends on top (rows come newest first, so ties keep their order).
  for (const r of [...rows].reverse().sort((a, b) => a.ts - b.ts)) {
    listed.add(r.key)
    const old = prev.seen.get(r.key)
    seen.set(r.key, { ts: r.ts, last: r.last, path: pathOf(r), card: who(r) })
    if (r.kind === 'active' || (old && old.ts === r.ts)) continue
    fresh.push({ ...who(r), id: `${r.key}@${r.ts}`, at: r.ts, did: r.kind === 'goal' ? { t: 'goal', name: r.label || r.goal || '' } : { t: 'view', path: pathOf(r) } })
  }
  for (const [key, s] of prev.seen) {
    if (listed.has(key)) continue
    fresh.push({ ...s.card, key, id: `${key}@left:${s.last}`, at: Math.min(clock, s.last + IDLE_MS), did: { t: 'left', path: s.path } })
  }
  if (first) fresh.sort((a, b) => a.at - b.at)
  const changed = fresh.length > 0 || seen.size !== prev.seen.size || [...seen].some(([k, v]) => prev.seen.get(k)?.last !== v.last || prev.seen.get(k)?.ts !== v.ts)
  if (!changed) return prev
  const cards = [...fresh.reverse(), ...prev.cards].slice(0, CARDS)
  return { cards, seen }
}
