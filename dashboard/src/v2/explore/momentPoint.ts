// What the chart's hover card reads of a point. Pure: momentPoint.test.ts.
import type { Bucket } from '../../lib/api'
import { dateFmt, fmtInt } from '../../lib/format'
import { tag } from '../../i18n'
import { signed } from '../briefing/compare'
import { dayMonth } from '../ui/DayChart'
import { copy } from './momentCopy'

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

/** One figure of the card: its number, and the whole phrase that holds it ("697 people"). */
export interface Line {
  kind: Facts['lead']
  num: string
  text: string
}

/** The figures of the card: the chosen number first, then the rest where above zero. Money only where `money` is given. */
export function linesOf(f: Facts, money: ((minor: number) => string) | null): { lead: Line; second: Line[] } {
  const line = (kind: Facts['lead'], num: string, say: (n: string) => string): Line => ({ kind, num, text: say(num) })
  const people = line('people', fmtInt(f.people), copy.people)
  const parts: Record<Facts['lead'], Line | null> = {
    people,
    signups: f.signups > 0 ? line('signups', fmtInt(f.signups), copy.signed) : null,
    money: money && f.money > 0 ? line('money', money(f.money), copy.sales) : null,
    leave: line('leave', `${fmtInt(f.leave * 100)}%`, copy.leave),
  }
  const lead = parts[f.lead] ?? people
  return { lead, second: [people, parts.signups, parts.money].filter((x): x is Line => !!x && x.kind !== lead.kind) }
}

/** How the point's people stand against the same point before, or else against its usual: a short line, the change as a tag, and both as shares of the longer one for the bar. */
export function againstOf(f: Facts): { text: string; tag?: { text: string; up: boolean }; bar?: { now: number; then: number } } | null {
  if (f.before) {
    const { name, was, delta } = f.before
    const top = Math.max(f.people, was, 1)
    return { text: copy.before(name, fmtInt(was), ''), tag: delta === null || delta === 0 ? undefined : { text: signed(delta), up: delta > 0 }, bar: { now: f.people / top, then: was / top } }
  }
  if (f.usual) return { text: copy.usual(fmtInt(f.usual.lo), fmtInt(f.usual.hi)) }
  return null
}
