// Opening, stepping and closing the window of a picked moment, and what it asks for. The address holds it ("xm=" the
// point's start on the site's clock), so a link opens it, a step stays in it and Back closes it. Pure parts: momentOpen.test.ts.
import type { Bucket, Filter, Point, ReportQuery } from '../../lib/api'
import { addDays, endOfMonth, type Range } from '../../lib/dates'
import { setView } from '../../lib/url'
import { dayMonth } from '../ui/DayChart'
import { CARD_ROWS } from './data/onePage'
import { labelOf } from './momentPoint'

/** What the address says of a point: "2026-09-30" for a day, week or month, "2026-09-30T14:00" for an hour. */
export const addressOf = (bucket: Bucket, start: string): string => (bucket === 'hour' ? start.slice(0, 16) : start.slice(0, 10))

/** Whether there is anything to open: a point with people in it, and not a time still to come (the site's clock "now"). */
const opens = (p: Point, now: string): boolean => p.visitors > 0 && p.t.slice(0, 16) <= now

/** The point of the chart an address names, or -1: a value that fits no point of what is drawn, or one with nobody in it, opens nothing. */
export function indexOfMoment(series: Point[], bucket: Bucket, xm: string | undefined, now: string): number {
  if (!xm || xm.includes('T') !== (bucket === 'hour')) return -1
  return series.findIndex((p) => addressOf(bucket, p.t) === xm && opens(p, now))
}

function lastDay(bucket: Bucket, day: string): string {
  if (bucket === 'week') return addDays(day, 6)
  return bucket === 'month' ? endOfMonth(day) : day
}

/** The days a point covers, cut to the page's period: a day or an hour is one day, a week seven, a month its own. */
export function spanOf(bucket: Bucket, start: string, range: Range): Range {
  const day = start.slice(0, 10)
  const last = lastDay(bucket, day)
  return { from: day < range.from ? range.from : day, to: last > range.to ? range.to : last }
}

/** The report of one moment: the page's filters and the days of the point, an hour narrowed with `hour`. No comparison. */
export function momentQuery(base: ReportQuery, bucket: Bucket, start: string, range: Range, filters: Filter[]): ReportQuery {
  const { from, to } = spanOf(bucket, start, range)
  const q: ReportQuery = { from, to, filters, testPayments: base.testPayments, attr: base.attr, limit: CARD_ROWS }
  return bucket === 'hour' ? { ...q, hour: Number(start.slice(11, 13)) } : q
}

/** The window's title: the time as the axis writes the day, an hour after it ("30 Sep, 14:00"). */
export function titleOfMoment(bucket: Bucket, start: string): string {
  if (bucket === 'hour') return `${dayMonth(start)}, ${start.slice(11, 16)}`
  return bucket === 'month' ? labelOf('month', start, 0) : dayMonth(start)
}

/** The nearest point before or after with people in it (an empty hour is passed over), or -1 when there is none. */
export function neighbour(series: Point[], at: number, dir: -1 | 1, now: string): number {
  let to = at + dir
  while (to >= 0 && to < series.length && !opens(series[to], now)) to += dir
  return to >= 0 && to < series.length ? to : -1
}

// The address the window was opened at, while it is the one we pushed: closing then goes Back, so Back and ✕ are the same step.
let pushed = false
if (typeof window !== 'undefined') window.addEventListener('popstate', () => (pushed = false))

export function openMoment(bucket: Bucket, start: string) {
  setView({ xm: addressOf(bucket, start) })
  pushed = true
}

/** A step moves within the window: the address is replaced, so Back still leaves it in one press. */
export function stepMoment(bucket: Bucket, start: string) {
  setView({ xm: addressOf(bucket, start) }, { replace: true })
}

export function closeMoment() {
  if (pushed) {
    pushed = false
    history.back()
  } else setView({ xm: undefined }, { replace: true })
}

/** "Show only this day": the page's period becomes the span and the window goes; what the page compares with stays. Back returns to the window. */
export function narrowToMoment(span: Range) {
  pushed = false
  setView({ period: 'custom', from: span.from, to: span.to, bucket: undefined, day: undefined, xm: undefined })
}
