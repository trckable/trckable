// A point of the chart that a person picked, and what its hover card reads. Pure: momentPoint.test.ts.
import type { Bucket, Point } from '../../lib/api'
import { dateFmt, fmtInt } from '../../lib/format'
import { tag } from '../../i18n'
import { signed } from '../briefing/compare'
import { dayMonth } from '../ui/DayChart'
import { copy } from './momentCopy'

/** The point picked: the chart's bucket, where it starts ("2026-09-30T15:00", the site's clock) and its name as the axis writes it. */
export interface MomentPoint {
  bucket: Bucket
  start: string
  label: string
}

/** What the card says of one point, all read from the report already loaded. */
export interface Facts {
  label: string
  people: number
  /** The same point of the period before, and how far this one stands from it. */
  before: { name: string; was: number; delta: number | null } | null
  usual: { lo: number; hi: number } | null
  signups: number
  money: number
  /** The number the page has chosen (leave: a share of 1), which leads the card. */
  lead: 'people' | 'signups' | 'money' | 'leave'
  leave: number
}

/** A point's name the way the axis writes it: "15:00" inside one day, "30 Sep" for a day, "30 Sep 15:00" for hours of many days, "Sep 2026" for a month. */
export function labelOf(bucket: Bucket, t: string, points: number): string {
  if (bucket === 'hour') return points <= 24 ? t.slice(11, 16) : `${dayMonth(t)} ${t.slice(11, 16)}`
  if (bucket === 'month') return dateFmt(tag ?? 'en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${t.slice(0, 10)}T12:00:00Z`))
  return dayMonth(t)
}

/** The lines of the card, top to bottom, in words: the chosen number first, then the rest where above zero. Money only where `money` is given. */
export function linesOf(f: Facts, money: ((minor: number) => string) | null): { lead: string; second: string[] } {
  const people = copy.people(fmtInt(f.people))
  const parts: Record<Facts['lead'], string | null> = {
    people,
    signups: f.signups > 0 ? copy.signed(fmtInt(f.signups)) : null,
    money: money && f.money > 0 ? copy.sales(money(f.money)) : null,
    leave: copy.leave(`${fmtInt(f.leave * 100)}%`),
  }
  const lead = parts[f.lead] ?? people
  const rest = [f.lead === 'people' ? null : people, f.lead === 'signups' ? null : parts.signups, f.lead === 'money' ? null : parts.money].filter((x): x is string => !!x && x !== lead)
  return { lead, second: rest }
}

/** How the point stands against the same one before, or else against its usual: one short line, or none. */
export function againstOf(f: Facts): string | null {
  if (f.before) return copy.before(f.before.name, fmtInt(f.before.was), f.before.delta === null ? '' : signed(f.before.delta))
  if (f.usual) return copy.usual(fmtInt(f.usual.lo), fmtInt(f.usual.hi))
  return null
}

/** The point of a series bucket: what the lists of that moment are asked for. */
export const pointOf = (bucket: Bucket, p: Point, label: string): MomentPoint => ({ bucket, start: p.t, label })
