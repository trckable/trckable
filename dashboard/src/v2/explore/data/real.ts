// Explore's numbers from the API, and nothing the API does not already say: the period's report (this one and the one
// before it, in one request), the funnel, Search Console, Web Vitals, mentions, the robots, the incident record and the
// saved views. Each section is asked for when it is opened.
import { api, cachedReport, call, rangeQS, type Filter, type Report, type ReportQuery, type WebVitals } from '../../../lib/api'
import { more } from '../../../lib/apiMore'
import { extrasApi } from '../../../features/extras/extrasApi'
import { brandOf } from '../../../lib/brandIcons'
import { channelLabel } from '../../../lib/palette'
import { copy } from '../copy'
import { MIN_VITALS } from '../../../lib/api'
import { queryOf } from '../../../lib/dashQuery'
import { countedOncePerDay } from '../../../lib/oncePerDay'
import { addDays, diffDays, fmtRange, todayIn, type Range } from '../../../lib/dates'
import { parseFilterParam } from '../../../lib/filterSet'
import { writeView } from '../../../lib/url'
import { startOfDay, uptimeOf } from '../../../features/incidents/model'
import { incidents } from '../../../features/incidents/api'
import { mentionsApi, type Period } from '../../../features/mentions/api'
import { siteNow } from '../../briefing/chart'
import { againstName } from '../../briefing/compare'
import { read as readHistory } from '../../briefing/useHistory'
import { hourTable, stretchBand } from '../../briefing/usual'
import { usualBand } from '../../briefing/useSlices'
import type { Usual } from '../../briefing/model'
import { funnelBuilt } from '../../setup/funnelBuilt'
import { seeMoney, seeNetworks } from '../sections'
import type { Down, SavedView, Tab } from '../types'
import { basisOf, type Basis } from './basis'
import { seenWindow, type Seen } from '../googlePath'
import { insightOf } from './insight'
import { ENOUGH, headline, mainOf, ranked, rateOf, type QualityRow } from './quality'
import { EXPLORE_ROWS, LINKS_ROWS } from './rows'
import { scaled, withSourceUsuals } from './scaled'
import { mapEngage, mapOverview, mapTable, mapTops, optionsOf, uptimeXkc, type Uptime } from './mapReport'
import { mapSlowCost } from './slowCost'
import { mapNetworks } from './networks'
import { mapFunnel, stepsOf, mapLinks, mapMentions, mapSales, salesCountries, mapSearch, mapSpeed } from './mapSections'
import type { DataCtx, Meta, TabData } from './useExplore'
import { dateFmt } from '../../../lib/format'

/** Explore asks for the deep report: the breakdowns of regions, cities, exit pages and the rest ride in the same read. */
/** The people of this period are counted once per day: a site without cookies, over more than one day. */
const once = (c: DataCtx) => countedOncePerDay(c.site.cookieless, diffDays(c.range.from, c.range.to) + 1)
const query = (c: DataCtx, filters: Filter[] = c.filters): ReportQuery => ({ ...queryOf({ ...c.view, filters }, c.range), deep: true, limit: EXPLORE_ROWS })
/** The one page's read: the deep report, which numbers, chart and the first three cards are all drawn from. */
export const loadPage = (c: DataCtx, signal: AbortSignal): Promise<Report> => cachedReport(c.site.id, query(c), undefined, signal)

/** Overview and What changed read only pages, sources and the other plain breakdowns, never the deep ones, so they ask for the lighter report and it comes back sooner. */
const plainQuery = (c: DataCtx): ReportQuery => ({ ...query(c), deep: false })

/** How people read, this period and the one before it (the reading depth is read for each; a site without it says a dash). */
async function engagement(c: DataCtx, q: ReportQuery, report: Report, signal?: AbortSignal) {
  const p = before(report)
  const [cur, prev] = await Promise.all([more.scroll(c.site.id, q, signal).catch(() => undefined), report.previous ? more.scroll(c.site.id, { ...q, from: p.from, to: p.to, compare: undefined }, signal).catch(() => undefined) : undefined])
  return mapEngage({ kpis: report.current.kpis, scroll: cur }, report.previous ? { kpis: report.previous.kpis, scroll: prev } : undefined)
}

/** The range the report compared with: the period before. */
const before = (r: Report): Range => ({ from: r.previous_from ?? r.from, to: r.previous_to ?? r.to })

const clock = (unix: number, tz: string, today: string): string => {
  const parts = dateFmt('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(unix * 1000))
  const at = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const day = `${at('year')}-${at('month')}-${at('day')}`
  return day === today ? `${at('hour')}:${at('minute')}` : `${day.slice(5)} ${at('hour')}:${at('minute')}`
}

/** What the incident record says about the period: how much of it the site answered, and each time it did not. */
async function periodUptime(c: DataCtx): Promise<Uptime> {
  const { site, range } = c
  if (!site.watched_since) return { pct: null, down: [], lost: 0 }
  const now = Math.floor(Date.now() / 1000)
  const to = Math.min(startOfDay(range.to, site.timezone) + 86400, now)
  const from = Math.min(Math.max(startOfDay(range.from, site.timezone), site.watched_since), to)
  const r = await incidents.period(site.id, from, to)
  const lost = r.summary.seconds
  const today = todayIn(site.timezone)
  const down: Down[] = r.incidents.map((x) => {
    const end = x.ended_at ?? now
    return { from: clock(x.started_at, site.timezone, today), to: clock(end, site.timezone, today), min: end - x.started_at < 60 ? 0 : Math.round((end - x.started_at) / 60) }
  })
  return { pct: uptimeOf(to - from, lost, r.quiet_tracked, r.summary.paused)?.pct ?? null, down, lost }
}

/** The usual the Briefing tells a single day against: the same weekday's last weeks, up to the same time of day. */
async function usualOf(c: DataCtx): Promise<Usual | null> {
  if (c.range.from !== c.range.to) return null
  return call<Usual>('GET', `/sites/${encodeURIComponent(c.site.id)}/usual${rangeQS({ from: c.range.from, to: c.range.to })}`, undefined, undefined, true).catch(() => null)
}

/** One day is told against the Briefing's usual, not against all of the day before: the earlier day's figures are scaled to it (a day still going is only partly there). Longer periods keep the period before, and say so. */
async function toBasis(c: DataCtx, r: Report, early: Early | null): Promise<{ report: Report; basis: Basis }> {
  const basis = basisOf({ range: c.range, filters: c.filters, compare: c.view.compare })
  if (basis !== 'usual') return { report: r, basis }
  const pre = early ?? earlyOf(c)
  // The sources' usuals go out with the other two reads, not after them.
  const top = (r.current.dims.referrer ?? []).filter((x) => x.value && x.value.replace(/^www\./, '') !== c.site.domain.replace(/^www\./, '')).slice(0, 6)
  const asked = (r.previous?.kpis.visitors ?? 0) > 0 ? Promise.all(top.map((x) => usualBand(c.site.id, c.range.to, [{ dim: 'referrer', value: x.value }]))) : Promise.resolve([])
  const [u, got, bands] = await Promise.all([pre.usual, usualHours(c, r, pre.history), asked])
  const hours = got?.people ?? null
  const was = r.previous?.kpis.visitors ?? 0
  // The hours of the weeks before come first, as in the Briefing; the server's usual for the day is the other way to it.
  const usual = hours ?? (u && u.average >= 5 ? u.average : null)
  if (!r.previous || usual === null || was <= 0) return { report: r, basis: usual === null ? 'previous' : 'usual' }
  const scaledPrev = scaled(r.previous, usual / was, got?.money)
  // The sources the Briefing tells apart are told against the same usual here (the top six, as there).
  const usuals = new Map<string, number>()
  top.forEach((x, i) => {
    const b = bands[i]
    if (b) usuals.set(x.value, b.c)
  })
  return { report: { ...r, previous: withSourceUsuals(scaledPrev, usuals) }, basis: 'usual' }
}

type History = ReturnType<typeof historyOf>
/** The two reads the usual needs from the site and the day alone, started with the report instead of after it. */
interface Early {
  usual: Promise<Usual | null>
  history: History
}
const earlyOf = (c: DataCtx): Early => ({ usual: usualOf(c), history: historyOf(c) })
function historyOf(c: DataCtx) {
  if (c.range.from !== c.range.to) return Promise.resolve(null)
  const today = todayIn(c.site.timezone)
  return readHistory(c.site.id, addDays(today, -56), addDays(today, -1), 'hour').catch(() => null)
}

/** What the same hours of the last eight weeks brought, the part of the day that has happened (as the Briefing counts it). */
async function usualHours(c: DataCtx, r: Report, history: History): Promise<{ people: number; money: number } | null> {
  if (c.range.from !== c.range.to || r.bucket !== 'hour') return null
  const today = todayIn(c.site.timezone)
  const hist = await history
  const table = hist ? hourTable(hist, today) : null
  if (!table) return null
  const clock = siteNow(c.site.timezone, new Date())
  const nowHour = Number(clock.slice(11, 13)) + Number(clock.slice(14, 16)) / 60
  const live = c.range.to === today
  const hours = r.current.series
    .map((p) => ({ day: p.t.slice(0, 10), hour: Number(p.t.slice(11, 13)) }))
    .filter((h) => !(live && h.day === today && h.hour > nowHour))
    .map((h) => ({ ...h, fr: live && h.day === today ? Math.min(1, Math.max(0, nowHour - h.hour)) : 1 }))
  const sales = hist ? hourTable(hist, today, 'short', (p) => p.revenue ?? 0, true) : null
  return { people: stretchBand(table, hours).c, money: sales ? stretchBand(sales, hours, 'short', true).c : 0 }
}

const periodFor = (c: DataCtx): Period => {
  const days = diffDays(c.range.from, c.range.to) + 1
  if (days <= 7) return '7d'
  if (days <= 30) return '30d'
  return days <= 90 ? '90d' : '1y'
}

/** Whether Search Console is connected: the menu's read and the Briefing's, started together, are one request. */
const connected = new Map<string, { at: number; p: Promise<{ connected: boolean }> }>()
function searchOn(site: string): Promise<{ connected: boolean }> {
  const seen = connected.get(site)
  if (seen && Date.now() - seen.at < 3000) return seen.p
  const p = more.searchConsole(site)
  connected.set(site, { at: Date.now(), p })
  return p
}

/** What Google says of the site for the days it has, where Search Console is connected; nothing where it is not or does not answer. */
async function googleSeen(c: DataCtx, today: string, signal: AbortSignal): Promise<Seen | null> {
  try {
    const conn = await searchOn(c.site.id)
    if (!conn.connected) return null
    const days = seenWindow(c.range, today)
    const r = await more.searchReport(c.site.id, { ...query(c), from: days.from, to: days.to, compare: undefined }, 'date', signal)
    return { shown: r.impressions, clicked: r.clicks }
  } catch {
    return null
  }
}

export async function loadTab(tab: Tab, c: DataCtx, signal: AbortSignal, soon?: (d: TabData) => void): Promise<TabData> {
  const q = query(c)
  const today = todayIn(c.site.timezone)
  switch (tab) {
    case 'changed':
    {
      // Measured against the same period as the changes below it: the cards and the table have to agree.
      const [report, uptime, google] = await Promise.all([cachedReport(c.site.id, plainQuery(c), undefined, signal), periodUptime(c), c.filters.length === 0 ? googleSeen(c, today, signal) : null])
      return { ...mapOverview(report, { money: c.money, uptime, now: today, once: once(c), basis: 'previous', off: c.view.compare === 'none', against: againstName(c.view.period, c.view.compare === 'none' ? 'previous' : c.view.compare, c.range) }), report, google }
    }
    case 'overview': {
      const pre = basisOf({ range: c.range, filters: c.filters, compare: c.view.compare }) === 'usual' ? earlyOf(c) : null
      const [raw, uptime] = await Promise.all([cachedReport(c.site.id, plainQuery(c), undefined, signal), periodUptime(c)])
      const against = c.view.compare === 'none' ? undefined : againstName(c.view.period, c.view.compare, c.range)
      const cards = (report: Report, basis: Basis) => mapOverview(report, { money: c.money, uptime, now: today, once: once(c), basis, against, off: c.view.compare === 'none' })
      // The cards show from the plain report at once; the numbers told against the usual replace them when they are here.
      if (pre) soon?.({ ...cards(raw, 'previous'), report: raw })
      const { report, basis } = await toBasis(c, raw, pre)
      // The chart over the cards is drawn from the plain report: it has its own usual.
      return { ...cards(report, basis), report: raw }
    }
    case 'funnels': {
      const report = await cachedReport(c.site.id, q, undefined, signal)
      const pages = report.current.dims.entry_page ?? []
      const goal = (report.current.goals ?? [])[0]
      const steps = stepsOf(c.view.funnel, pages, goal, !!report.current.money)
      if (steps.length < 2) return mapFunnel({ cur: [], report, ghost: !report.current.money })
      funnelBuilt(c.site.id, c.view.funnel?.length ?? 0)
      const p = before(report)
      const [cur, prev] = await Promise.all([more.funnel(c.site.id, q, steps), report.previous ? more.funnel(c.site.id, { ...q, from: p.from, to: p.to, compare: undefined }, steps) : Promise.resolve(null)])
      return mapFunnel({ cur: cur.steps, prev: prev?.steps, report, ghost: !report.current.money })
    }
    case 'sales': {
      const report = await cachedReport(c.site.id, q, undefined, signal)
      const split = await extrasApi.payments(c.site.id, q, 0, 1).then((d) => d.countries, () => undefined)
      return mapSales(report.current.money, fmtRange(c.range, today), salesCountries(split, report.current.revenue_dims?.country ?? []))
    }
    case 'search': {
      const conn = await more.searchConsole(c.site.id)
      if (!conn.connected) return { on: false, enough: false, kcs: [], queries: [], pages: [], days: [], seen: 0, clicked: 0, window: '' }
      // Google's numbers run a few days behind: one window for the tiles, the table of sources and the chart, the last complete days and as many as the period.
      const w = seenWindow(c.range, today)
      const gq = { ...q, from: w.from, to: w.to, compare: undefined }
      const prevTo = addDays(w.from, -1)
      const p = { from: addDays(prevTo, -diffDays(w.from, w.to)), to: prevTo }
      const [query_, pages, days, prev] = await Promise.all([more.searchReport(c.site.id, gq, 'query', signal), more.searchReport(c.site.id, gq, 'page', signal), more.searchReport(c.site.id, gq, 'date', signal).catch(() => undefined), more.searchReport(c.site.id, { ...gq, from: p.from, to: p.to }, 'query', signal).catch(() => undefined)])
      return mapSearch({ query: query_, pages, days, prev, window: fmtRange(w, today) })
    }
    case 'paths': {
      const r = await more.paths(c.site.id, q, signal)
      return { ...r, first: r.first ?? null, last: r.last ?? null }
    }
    case 'quality': {
      const report = await cachedReport(c.site.id, q, undefined, signal)
      // Named sources: each referring site, and Direct (which has no referrer, so it comes from the channels).
      const direct = (report.current.dims.channel ?? []).filter((r) => r.value === 'Direct' && r.visitors > 0).map((r) => ({ ...r, value: '' }))
      const top = [...(report.current.dims.referrer ?? []).filter((r) => r.value && r.visitors > 0), ...direct].sort((a, b) => b.visitors - a.visitors).slice(0, 6)
      const goal = report.current.signup?.goal ?? report.current.goals?.[0]?.value ?? null
      const paid = !!report.current.money
      const main = mainOf(goal !== null, paid)
      const rows = await Promise.all(top.map(async (s): Promise<QualityRow> => {
        const filters = [...c.filters, s.value ? { dim: 'referrer', value: s.value } : { dim: 'channel', value: 'Direct' }]
        const one = await cachedReport(c.site.id, { ...query(c, filters), compare: undefined, cfrom: undefined, cto: undefined, sofar: false }, undefined, signal)
        const page = one.current.dims.entry_page?.[0]?.value ?? null
        const reached = goal === null ? null : (one.current.goals ?? []).find((g) => g.value === goal)?.visitors ?? 0
        const speed = page ? await more.vitals(c.site.id, { ...q, filters: [...c.filters, { dim: 'page', value: page }] }).catch(() => null) : null
        const k = one.current.kpis
        return {
          value: s.value,
          name: s.value ? brandOf(s.value)?.name ?? s.value.replace(/^www\./, '') : copy.direct,
          channel: s.value ? channelLabel(one.current.dims.channel?.[0]?.value ?? '') : '',
          people: s.visitors,
          page,
          engaged: k.sessions > 0 && s.visitors >= ENOUGH ? 1 - k.bounce_rate : null,
          goal: rateOf(reached, s.visitors),
          sales: paid ? rateOf(one.current.money?.paying_visitors ?? 0, s.visitors) : null,
          lcp: speed && (speed.lcp_n ?? 0) >= MIN_VITALS ? speed.lcp_ms ?? null : null,
        }
      }))
      return { say: headline(rows, main), main, goal, paid, rows: ranked(rows, main) }
    }
    case 'speed': {
      const report = await cachedReport(c.site.id, q, undefined, signal)
      const p = before(report)
      // A site that does not measure speed has none to show.
      const none: WebVitals = { samples: 0, good: 0 }
      const [cur, prev, cost, up] = await Promise.all([
        more.vitals(c.site.id, q).catch(() => none),
        more.vitals(c.site.id, { ...q, from: p.from, to: p.to, compare: undefined }).catch(() => undefined),
        more.slowCost(c.site.id, q).catch(() => null),
        periodUptime(c).catch(() => null),
      ])
      return { ...mapSpeed(cur, prev), cost: mapSlowCost(cost), uptime: up && uptimeXkc(up), down: up?.down ?? [] }
    }
    case 'networks': {
      const report = await cachedReport(c.site.id, q, undefined, signal)
      // A site that does not measure speed has no load times to show.
      const speed = await more.vitals(c.site.id, q).catch(() => null)
      return mapNetworks(report, speed)
    }
    case 'mentions': {
      const r = await mentionsApi.list(c.site.id, periodFor(c), signal)
      return mapMentions(r.mentions, c.site.timezone, today)
    }
    case 'outbound': {
      const r = await call<{ properties: { key: string; value: string; visitors: number }[] | null }>('GET', `/sites/${c.site.id}/report/goal-props${rangeQS(q)}&goal=outbound_click&limit=${LINKS_ROWS}`, undefined, signal)
      const rows = mapLinks(r.properties ?? [])
      const noneAtAll = rows.length === 0 && c.filters.length > 0 && !(await call<{ properties: unknown[] | null }>('GET', `/sites/${c.site.id}/report/goal-props${rangeQS({ ...q, filters: [] })}&goal=outbound_click&limit=1`, undefined, signal)).properties?.length
      // A share here is of the clicks listed (the report names no total for them).
      return { rows, of: rows.reduce((p, x) => p + x.v, 0), noneAtAll }
    }
    case 'highlights': case 'overtime': case 'hours': case 'revmap': case 'earners': case 'sells': case 'people': case 'retention': case 'vsale': case 'toconvert': case 'flow': case 'ai': case 'answers':
      // These read their own numbers (views/Hosted.tsx).
      return null
    default: {
      const raw = await cachedReport(c.site.id, q, undefined, signal)
      const { report } = await toBasis(c, raw, null)
      const table = mapTable(tab, report)
      if (tab === 'devices') return { ...table, tops: mapTops(report) }
      if (tab === 'pages') return { ...table, ...(c.view.compare !== 'none' ? { say: insightOf(table.rows) } : {}), engage: await engagement(c, q, raw, signal) }
      return tab === 'countries' && c.view.compare !== 'none' ? { ...table, say: insightOf(table.rows) } : table
    }
  }
}

const viewOf = (s: { id: string; name: string; query: string }): SavedView => ({ id: s.id, name: s.name, filters: new URLSearchParams(s.query).getAll('f').flatMap((f) => parseFilterParam(f) ?? []) })

/** What the menus need around the numbers: the values a filter can take, what is connected, the saved views. */
export async function loadMeta(c: DataCtx): Promise<Meta> {
  const [report, search, segments] = await Promise.all([
    cachedReport(c.site.id, query(c, [])),
    searchOn(c.site.id).then(
      (r) => r.connected,
      () => false,
    ),
    api.segments(c.site.id).then(
      (r) => r.segments ?? [],
      () => [],
    ),
  ])
  seeNetworks((report.current.dims.network ?? []).length > 0)
  seeMoney(!!report.current.money)
  return { connected: { rev: !!report.current.money, search, goals: (report.current.goals ?? []).length > 0 }, options: optionsOf(report.current), views: segments.map(viewOf), }
}

export async function saveView(site: string, view: DataCtx['view'], v: SavedView): Promise<void> {
  const q = writeView({ ...view, filters: v.filters, live: false, briefing: false, v: undefined }).slice(1)
  await more.saveSegment(site, v.name, q || 'view=briefing')
}

export async function removeView(site: string, v: SavedView): Promise<void> {
  if (v.id) await api.deleteSegment(site, v.id)
}

