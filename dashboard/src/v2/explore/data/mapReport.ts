// The report's answer, said as Explore's overview and tables. Pure: mapReport.test.ts.
import type { KPIs, Report, Result, Row as ApiRow, ScrollReport } from '../../../lib/api'
import type { ISODate } from '../../../lib/dates'
import { countryName, fmtDuration, fmtFixed, fmtInt, fmtPct, languageName, zoneName } from '../../../lib/format'
import { channelLabel } from '../../../lib/palette'
import { plainSpan } from '../../../lib/plainSpan'
import { baseEnough, tooFew } from '../../../lib/thin'
import { compareOf, whyNot } from '../../briefing/compare'
import { sourceName } from '../../briefing/model'
import { howName, isAppKey } from '../../../features/apps/copy'
import { copy } from '../copy'
import type { Down, FilterDim, How, Kc, Option, Overview, Row, Shape, Stat, Tab, Table, Top, Xkc } from '../types'
import type { Basis } from './basis'
import { changeOf, noteOf, rowsOf, statOf } from './stats'

/** What the uptime card needs: the share of the period the site answered, and the incidents of the period. */
export interface Uptime {
  /** Null while the site is not watched, or watched for too short a time to say. */
  pct: number | null
  down: Down[]
  lost: number
}

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase())
const host = (v: string) => v.replace(/^www\./, '')

function perOf(bucket: Report['bucket'], points: number): string {
  if (bucket === 'hour') return points > 48 ? copy.sixHours : copy.hour
  return bucket
}

function shapeOf(r: Report, against?: string): Shape | null {
  const series = r.current.series ?? []
  if (series.length < 2) return null
  const before = against ? compareOf(series, r.previous?.series, series.length, against) : null
  return { why: against && !before ? whyNot(series, r.previous?.series) : null }
}

/** The overview's four cards: people, a goal (or views), money (or uptime), and who left after one page. */
export function mapOverview(r: Report, o: { money?: (minor: number) => string; uptime: Uptime | null; now: ISODate; basis?: Basis; against?: string; once?: boolean; off?: boolean }): Overview {
  const cur = r.current
  const prev = r.previous
  const base = !!prev && baseEnough(prev.kpis.visitors)
  const dn = (s: Stat): 'dn' | '' => (!o.off && s.st === 'dn' ? 'dn' : '')
  const pe = (s: Stat): Kc['note'] => o.off ? { c: '', t: '' } : noteOf(s, copy.vs[o.basis ?? 'usual'], o.basis && o.basis !== 'usual' ? copy.asBefore : copy.asUsual, '', prev ? copy.tooLittleBefore : '')
  const people = statOf(cur.kpis.visitors, prev?.kpis.visitors, base)
  const goal = (cur.goals ?? []).find((g) => g.visitors > 0)
  const gs = goal ? statOf(goal.visitors, prev?.goals?.find((g) => g.value === goal.value)?.visitors, base) : null
  const views = statOf(cur.kpis.pageviews, prev?.kpis.pageviews, base)
  const series = cur.series ?? []
  const kcs: Kc[] = [
    { icon: 'people', label: copy.people, val: fmtInt(people.v), ...(o.once ? { unit: copy.oncePerDay } : {}), note: pe(people), vals: series.map((p) => p.visitors), st: dn(people), ...appChip(cur.dims.device_app, cur.kpis.visitors) },
    goal && gs
      ? { icon: 'goal', label: cap(goal.label || goal.value), val: fmtInt(goal.visitors), note: pe(gs), vals: [], share: people.v ? goal.visitors / people.v : 0, col: 'var(--mk-blue)', st: dn(gs) }
      : { icon: 'eye', label: copy.kc.views, val: fmtInt(views.v), note: pe(views), vals: series.map((p) => p.pageviews), col: 'var(--mk-blue)', st: dn(views) },
  ]
  if (cur.money && o.money) {
    const m = statOf(cur.money.revenue, prev?.money?.revenue, base)
    kcs.push({ icon: 'sales', label: copy.kc.money, val: o.money(cur.money.revenue), unit: copy.net, note: pe(m), vals: series.map((p) => p.revenue ?? 0), st: dn(m) })
  } else kcs.push(uptimeKc(o.uptime))
  const worse = !tooFew(cur.kpis.sessions) && base && cur.kpis.bounce_rate > (prev?.kpis.bounce_rate ?? 1) + 0.04
  kcs.push({
    icon: 'leave',
    label: copy.kc.leave,
    val: tooFew(cur.kpis.sessions) ? '–' : fmtPct(cur.kpis.bounce_rate),
    note: o.off ? { c: '', t: '' } : { c: worse ? 'dn' : '', t: worse ? copy.higher : copy.asUsual },
    vals: series.flatMap((p) => (p.bounce_rate === undefined ? [] : [p.bounce_rate])),
    lo: 0,
    hi: 0.8,
    col: 'var(--mk-blue)',
    st: o.off || !worse ? '' : 'dn',
  })
  return {
    kcs,
    visits: Object.values(mapVisits(cur, base ? prev : undefined)),
    per: perOf(r.bucket, series.length),
    shape: shapeOf(r, o.against),
    down: o.uptime?.down ?? [],
    lost: o.uptime?.pct == null ? null : o.uptime.lost,
    of: cur.kpis.visitors,
  }
}

/** The uptime as a card of Site health, beside the speed cards. */
export function uptimeXkc(u: Uptime | null): Xkc {
  const k = uptimeKc(u)
  return { icon: k.icon, label: k.label, val: k.val, tag: '', tone: k.st, detail: k.note.t }
}

function uptimeKc(u: Uptime | null): Kc {
  const down = (u?.lost ?? 0) > 0
  let note = copy.noDowntime
  if (down) note = copy.downFor(plainSpan(u?.lost ?? 0))
  if (u === null || u.pct === null) note = copy.checksOff
  return {
    icon: 'uptime',
    label: copy.kc.uptime,
    val: u?.pct == null ? '–' : `${fmtFixed(u.pct, 2)}%`,
    note: { c: down ? 'dn' : '', t: note },
    // The incident record has no curve to draw: a line of made-up points would pass for one.
    vals: [],
    st: down ? 'dn' : '',
  }
}

interface TableCfg {
  /** The report's dimension the rows come from. */
  key: string
  /** The filter a tapped row sets (none: the rows only read). */
  dim?: string
  name: (v: string) => string
  code?: boolean
}

/** The tables of where a visit began or ended: each row also says how many of its visits stopped there after one page. */
const LEAVES = new Set(['entry_page', 'exit_page'])

const TABLES: Partial<Record<Tab, TableCfg>> = {
  pages: { key: 'page', dim: 'page', name: (v) => v },
  sources: { key: 'referrer', dim: 'referrer', name: (v) => host(v) || copy.direct },
  channel: { key: 'channel', dim: 'channel', name: (v) => channelLabel(v) },
  utm: { key: 'campaign', dim: 'campaign', name: (v) => v },
  countries: { key: 'country', dim: 'country', name: countryName, code: true },
  devices: { key: 'device', dim: 'device', name: (v) => v },
  browsers: { key: 'browser', name: (v) => v },
  entries: { key: 'entry_page', dim: 'entry_page', name: (v) => v },
  exits: { key: 'exit_page', dim: 'exit_page', name: (v) => v },
  groups: { key: 'group', dim: 'group', name: (v) => v },
  regions: { key: 'region', dim: 'region', name: (v) => v },
  cities: { key: 'city', dim: 'city', name: (v) => v },
  utmsource: { key: 'source', dim: 'source', name: (v) => v },
  medium: { key: 'medium', dim: 'medium', name: (v) => v },
  bversion: { key: 'browser_version', dim: 'browser_version', name: (v) => v },
  screens: { key: 'screen', dim: 'screen', name: (v) => v },
  languages: { key: 'language', dim: 'language', name: languageName },
  timezones: { key: 'timezone', dim: 'timezone', name: zoneName },
}

/** A visit has one entry page but many pages and sections, and a sale belongs to the visit: nothing to attribute to those. */
const NO_SALE = new Set(['page', 'group', 'exit_page', 'hostname'])

/** Signups are counted for the visit's own dimensions; a page or a section is not one. */
const NO_SIGNUP = new Set(['page', 'group', 'hostname'])

/** A table's rows from a period's report. Sources lists each referring site, and Direct too: a direct visit has no referrer, so it comes from the channels. */
function withDirect(tab: Tab, p: Result): ApiRow[] | null | undefined {
  const rows = p.dims[TABLES[tab]?.key ?? '']
  if (tab !== 'sources') return rows
  if (!rows) return rows
  const direct = (p.dims.channel ?? []).filter((x) => x.value === 'Direct' && x.visitors > 0).map((x) => ({ ...x, value: '' }))
  return [...rows.filter((x) => x.value !== ''), ...direct].sort((a, b) => b.visitors - a.visitors)
}

/** A table of people for one tab: the dimension's rows against the period before, each said in its own words. */
export function mapTable(tab: Tab, r: Report): Table {
  const t = TABLES[tab]
  if (!t) return { rows: [], of: r.current.kpis.visitors }
  const cur = withDirect(tab, r.current) ?? []
  const prev = r.previous ? withDirect(tab, r.previous) : undefined
  // Only the breakdowns the server attributes sales to carry them (not regions, cities, languages, screens...): a column of zeros there would say nobody paid.
  const attributed = cur.some((x) => x.revenue !== undefined) || !!r.current.revenue_dims?.[t.key]
  const sales = !!r.current.money && !NO_SALE.has(t.key) && attributed
  // The rows carry what they earned; the top list covers a row the report left without it.
  const paid = new Map<string, ApiRow>()
  if (sales) {
    for (const x of r.current.revenue_dims?.[t.key] ?? []) paid.set(x.value, x)
    for (const x of cur) if (x.revenue !== undefined) paid.set(x.value, x)
  }
  const signups = !!r.current.signup && !NO_SIGNUP.has(t.key)
  const joined = new Map(cur.map((x) => [x.value, x.signups ?? 0]))
  const bounced = LEAVES.has(t.key) ? new Map(cur.map((x) => [x.value, x])) : null
  const extra = (v: string): Partial<Row> => ({
    ...(bounced ? { br: (bounced.get(v)?.sessions ?? 0) > 0 ? bounced.get(v)?.bounce_rate ?? 0 : undefined } : {}),
    ...(t.code ? { code: v } : {}),
    ...(signups ? { su: joined.get(v) ?? 0 } : {}),
    ...(sales ? { cust: paid.get(v)?.customers ?? 0, rev: paid.get(v)?.revenue ?? 0 } : {}),
  })
  const rows = rowsOf(cur, prev, r.previous?.kpis.visitors, t.name, extra)
  const how = t.key === 'device' ? howParts(r.current.dims.device_app) : []
  return { rows, dim: t.dim, of: r.current.kpis.visitors, ...(how.length ? { how } : {}) }
}

/** The ways people opened the site, busiest first, once any came by an app (a web view's or a social app's): with only browser and desktop visits there is nothing to tell apart, and nothing is returned. */
export function howParts(apps: ApiRow[] | null | undefined): How[] {
  const parts = (apps ?? []).filter((a) => a.visitors > 0).map((a) => ({ key: a.value, name: howName(a.value), v: a.visitors }))
  return parts.some((p) => isAppKey(p.key)) ? parts.sort((a, b) => b.v - a.v) : []
}

/** The least share of people that makes the site's app worth a line on the Overview. */
export const APP_CHIP_MIN = 0.05

/** The line under the people number: how many used the site's app, once at least 5% did. Tapping it filters to the app's visits. */
export function appChip(apps: ApiRow[] | null | undefined, people: number): { chip?: Kc['chip'] } {
  const share = appShare(apps, people)
  return share >= APP_CHIP_MIN ? { chip: { text: copy.usedApp(`${Math.round(share * 100)}%`), dim: 'app', value: 'app' } } : {}
}

/** The share of the period's people who used the site's app (an app's web view on a phone, a tablet or a desktop), 0 to 1; social apps are not the site's own. */
export function appShare(apps: ApiRow[] | null | undefined, people: number): number {
  const own = (apps ?? []).filter((a) => a.value.endsWith('|app')).reduce((n, a) => n + a.visitors, 0)
  return people > 0 ? own / people : 0
}

const OPTION_DIMS: Record<FilterDim, { dim: string; name: (v: string) => string }> = {
  referrer: { dim: 'referrer', name: (v) => sourceName(v) || host(v) },
  page: { dim: 'page', name: (v) => v },
  country: { dim: 'country', name: countryName },
  device: { dim: 'device', name: (v) => v },
  device_app: { dim: 'device_app', name: howName },
}

/** The values a filter can take, from what the period saw. */
export function optionsOf(cur: Result): Partial<Record<FilterDim, Option[]>> {
  const out: Partial<Record<FilterDim, Option[]>> = {}
  for (const [k, o] of Object.entries(OPTION_DIMS) as [FilterDim, (typeof OPTION_DIMS)[FilterDim]][]) {
    const rows: ApiRow[] = cur.dims[o.dim] ?? []
    out[k] = rows.filter((r) => r.visitors > 0).map((r) => ({ val: r.value, name: o.name(r.value) }))
  }
  return out
}

/** The device, browser and system most people used: each one's share of the period's people. */
export function mapTops(r: Report): Top[] {
  const people = r.current.kpis.visitors
  return (['device', 'browser', 'os'] as const).flatMap((dim) => {
    const top = (r.current.dims[dim] ?? []).reduce<ApiRow | null>((best, x) => (x.visitors > (best?.visitors ?? 0) ? x : best), null)
    return top && people > 0 ? [{ dim, val: top.value, share: top.visitors / people }] : []
  })
}

/** Reading depth in whole percents (the report writes a share as 0 to 1 or 0 to 100). */
const depthOf = (x: number) => Math.round(x <= 1 ? x * 100 : x)

type Kp = { kpis: KPIs }

const engagedOf = (k: KPIs) => Math.round(k.sessions * (1 - k.bounce_rate))

/** One card of numbers: its value against the same number in the period before; a dash when the period had nothing to measure. */
function visitCard(icon: string, label: string, val: string, cur: number | undefined, was: number | undefined, wasText: string): Xkc {
  return cur === undefined ? { icon, label, val: '–', tag: '', tone: '', detail: '' } : { icon, label, val, ...changeOf(cur, was, copy.asUsual), detail: was ? copy.was(wasText) : '' }
}

/** How many visits stayed past the first page, how many pages one reads and how long it lasts: each against the period before. */
export function mapVisits(now: Kp, before?: Kp): { engaged: Xkc; perVisit: Xkc; time: Xkc } {
  const k = [now.kpis, before?.kpis] as const
  return {
    engaged: visitCard('spark', copy.engage.engaged, fmtInt(engagedOf(k[0])), k[0].sessions > 0 ? engagedOf(k[0]) : undefined, k[1] && engagedOf(k[1]), fmtInt(k[1] ? engagedOf(k[1]) : 0)),
    perVisit: visitCard('layers', copy.engage.perVisit, fmtFixed(k[0].views_per_session, 1), k[0].sessions > 0 ? k[0].views_per_session : undefined, k[1]?.views_per_session, fmtFixed(k[1]?.views_per_session ?? 0, 1)),
    time: visitCard('clock', copy.engage.time, fmtDuration(k[0].avg_session_s), k[0].sessions > 0 ? k[0].avg_session_s : undefined, k[1]?.avg_session_s, fmtDuration(k[1]?.avg_session_s ?? 0)),
  }
}

/** How people read the pages: five numbers, each against the period before. A number the period could not measure says a dash. */
export function mapEngage(now: { kpis: KPIs; scroll?: ScrollReport }, before?: { kpis: KPIs; scroll?: ScrollReport }): Xkc[] {
  const read = (s?: ScrollReport) => (s && s.samples > 0 ? { avg: Math.round(s.avg), deep: depthOf(s.reached[2]) } : undefined)
  const [a, b] = [read(now.scroll), before && read(before.scroll)]
  const v = mapVisits(now, before)
  return [visitCard('scroll', copy.engage.scroll, `${a?.avg}%`, a?.avg, b?.avg, `${b?.avg}%`), v.time, visitCard('scroll', copy.engage.deep, `${a?.deep}%`, a?.deep, b?.deep, `${b?.deep}%`), v.engaged, v.perVisit]
}
