// The chart's numbers from the report: which points are drawn, where the hours still to come begin, the band and the
// outages. Pure: chart.test.ts.
import type { Bucket, Point, Result } from '../../lib/api'
import { fmtDay } from '../../lib/dates'
import type { ChartIn, Down } from '../ui/DayChart'
import type { Band } from './usual'
import { dateFmt } from '../../lib/format'
import { compareOf, pairAt, sameGrain } from './compare'

const pad = (n: number) => String(n).padStart(2, '0')

/** The site's clock as "2026-10-16T16:30", for a time zone. */
export function siteNow(tz: string, now = new Date()): string {
  try {
    const p = Object.fromEntries(dateFmt('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(now).map((x) => [x.type, x.value]))
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
  } catch {
    return now.toISOString().slice(0, 16)
  }
}

interface ChartArgs {
  cur: Result
  prev?: Result
  bucket: Bucket
  /** The site's clock now, when the period includes it. */
  nowT?: string
  downs?: Down[]
  notes?: { i: number; text: string }[]
  /** The usual band of each bucket of the period, when the site's own history says it (else the period before, a quarter either way). */
  bands?: (Band | null)[]
  /** What the period before is called ("last month"). Absent: no comparison is asked for. */
  against?: string
}

const bandFrom = (was: number[], i: number): Band => {
  const c = was[i] ?? 0
  return { c, lo: Math.floor(c * 0.75), hi: Math.ceil(c * 1.25) + 1 }
}

export function chartOf(a: ChartArgs): ChartIn {
  const hourly = a.bucket === 'hour'
  const nowDay = a.nowT?.slice(0, 10)
  const live = !!a.nowT && a.cur.series.some((p) => p.t.slice(0, 10) === nowDay)
  let pts: Point[] = a.cur.series
  let e = 0
  // A day is drawn whole: its axis runs to the end of the site's day, the hours still to come shaded (a site whose clock
  // is at 00:12 would otherwise show a chart that ends at 05:00). A longer stretch shows all of its buckets too.
  const span = a.cur.series.length
  if (live && a.nowT) {
    const nowHour = Number(a.nowT.slice(11, 13)) + Number(a.nowT.slice(14, 16)) / 60
    const key = a.nowT.slice(0, hourly ? 13 : 10)
    const idx = a.cur.series.findIndex((p) => p.t.slice(0, key.length) === key)
    e = (idx < 0 ? 0 : idx) + (hourly ? nowHour - Math.floor(nowHour) : nowHour / 24)
    pts = pts.filter((p) => p.t.slice(0, key.length) <= key)
  }
  const was = sameGrain(a.cur.series, a.prev?.series) ? (a.prev?.series ?? []).map((p) => p.visitors) : []
  const band = (a.bands ? a.bands.filter(Boolean).length >= a.cur.series.length / 2 : was.length >= pts.length / 2) && pts.length > 1
  // The buckets that are over count in the change over the chart; the one still going does not.
  const done = live && pts.length > 1 ? pts.length - 1 : pts.length
  const cmp = a.against ? compareOf(a.cur.series, a.prev?.series, done, a.against) : null
  const points = pts.map((p, i) => {
    const h = Number(p.t.slice(11, 13))
    const fr = live && hourly && i === pts.length - 1 ? Math.min(1, Math.max(0, e - i)) : 1
    const v = fr >= 0.25 ? Math.round(p.visitors / fr) : p.visitors
    const day = fmtDay(p.t.slice(0, 10))
    const days = a.cur.series.length > 24
    const name = hourly ? `${days ? `${day} ` : ''}${pad(h)}:00` : day
    // The same bucket of the period before, as the report has it; a bucket still going has no change to tell yet.
    const { was: before, delta } = pairAt(cmp, p.visitors, i, done)
    return { i, name, v, raw: p.visitors, was: before, delta }
  })
  return {
    points,
    full: a.cur.series.length,
    span,
    live,
    band,
    usual: a.cur.series.map((_, i) => (a.bands ? a.bands[i] ?? null : bandFrom(was, i))).map((b) => (b ? { lo: b.lo, hi: b.hi } : null)),
    compare: cmp,
    bucket: a.bucket,
    downs: a.downs ?? [],
    notes: a.notes ?? [],
  }
}
