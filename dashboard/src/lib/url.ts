// Every view is a URL: period, comparison, filters, mode and the scrubbed day
// live in the address bar, so any screen can be bookmarked or shared.
import { useSyncExternalStore } from 'react'
import type { Filter, FunnelStep } from './api'
import type { CompareMode } from './dates'
import { filterParam, parseFilterParam } from './filterSet'
import { isShared } from './me'
import { sharePeriodOf } from './sharePeriods'
import { wantsBriefing } from './tab'

const EVENT = 'trckable:navigate'

function subscribe(fn: () => void) {
  window.addEventListener('popstate', fn)
  window.addEventListener(EVENT, fn)
  return () => {
    window.removeEventListener('popstate', fn)
    window.removeEventListener(EVENT, fn)
  }
}

const snapshot = () => location.pathname + location.search

export function useLocation() {
  useSyncExternalStore(subscribe, snapshot)
  return { path: location.pathname, params: new URLSearchParams(location.search), hash: location.hash }
}

// How many entries this app has pushed on the way here (kept in each entry's state, so it survives a reload and Back).
const stepOf = () => (history.state as { d?: number } | null)?.d ?? 0
let steps = typeof history === 'undefined' ? 0 : stepOf()
if (typeof window !== 'undefined') window.addEventListener('popstate', () => (steps = stepOf()))

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (to === snapshot()) return
  if (opts.replace) history.replaceState(history.state, '', to)
  else history.pushState({ d: ++steps }, '', to)
  window.dispatchEvent(new Event(EVENT))
}

/** The numbers the main chart can draw, besides visitors (its default). */
export const CHART_METRICS = ['pageviews', 'revenue', 'conversion', 'per-visitor', 'bounce', 'session'] as const
export type ChartMetricId = (typeof CHART_METRICS)[number]

export interface ViewState {
  period: string // preset id, or "custom" when from/to are set
  from?: string
  to?: string
  compare: CompareMode
  cfrom?: string
  cto?: string
  filters: Filter[]
  mode: 'core' | 'full'
  day?: string // scrubbed day
  test?: boolean // show test/sandbox payments instead of live ones
  bucket?: 'hour' | 'day' | 'week' | 'month' // chosen granularity; absent = trckable picks
  /** What the main chart shows; absent = visitors. */
  metric?: ChartMetricId
  /** Which visit a sale is credited to. Absent = last touch, what closed it. */
  attr?: 'first'
  /** Live mode: the site right now instead of the period's numbers. Absent
   *  in the address means the default (wantsLive, below); "data"
   *  is the person's choice of the period's numbers, kept when nothing else
   *  in the address would say so. */
  live?: boolean
  /** Data's second face: the day told in order (?view=briefing). Never together with live. */
  briefing?: boolean
  /** Full's funnel: its steps, in order ("fs=page:/pricing"). Absent = a suggested one. */
  funnel?: FunnelStep[]
  /** The old Data page's two views ('story' or 'explore'), only read so an address made before still opens: SiteHost sends it to the Briefing, or to Explore. */
  v?: string
  /** Explore opened from one of the story's answers: which, so the page can say so and lead back. */
  story?: string
  /** Data opened on a busy moment: when it began (unix seconds). The page marks it and says what it was. */
  surge?: number
  /** Explore's panel over the Briefing: which table it is on ("x=pages"). Absent = shut. */
  xp?: string
  /** What the panel narrows by, until it is closed (then it is kept as the page's own filters, if changed). */
  xf?: Filter[]
  /** The source whose details stand in Sources' right-hand panel ("xs=google"). Absent = none. */
  xs?: string
  /** The goal whose own page Explore's Goals tab shows ("xg=signup"). Absent = the list. */
  xg?: string
  /** Explore's details window is open on the table ("xw=1"): the table named by x, as a window over the page. Tables that stand under a card's More open it without this. */
  xw?: boolean
  /** The moment of the chart whose window is open ("xm=2026-09-30" a day, "xm=2026-09-30T14:00" an hour): where its bucket starts, on the site's clock. */
  xm?: string
}

/** Funnel steps from the address; anything but a page or a goal is dropped. */
function funnelOf(raw: string[]): FunnelStep[] | undefined {
  const steps: FunnelStep[] = []
  for (const r of raw.slice(0, 8)) {
    const i = r.indexOf(':')
    const kind = r.slice(0, i)
    if (i > 0 && (kind === 'page' || kind === 'goal')) steps.push({ kind, value: r.slice(i + 1) })
  }
  return steps.length ? steps : undefined
}

function liveOf(v: string | null): boolean | undefined {
  if (v === 'live') return true
  if (v === 'data' || v === 'briefing') return false
  return undefined
}

/** A preset period compares with the one before unless the address says otherwise (compare=none); a custom range compares with nothing until asked. */
function compareOf(v: string | null, period: string): CompareMode {
  if (v === 'previous' || v === 'year' || v === 'custom' || v === 'none') return v
  return period === 'custom' ? 'none' : 'previous'
}

/** The period an address without one means: 30 days, or Today while the site is in its first week and has no 30 days to show. Set by the page of a site before it reads the address. */
let defaultPeriod = '30d'
const WEEK = 7 * 86400

/** A site added less than a week ago opens on Today: a 30-day axis would be mostly days before it existed. */
export function setDefaultPeriodFor(site: { created_at?: number }, nowSec = Math.floor(Date.now() / 1000)) {
  defaultPeriod = site.created_at && nowSec - site.created_at < WEEK ? 'today' : '30d'
}

/** A calendar day written YYYY-MM-DD, or undefined: "2026-13-45" and "abc" are no day. */
function dayOf(v: string | null): string | undefined {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined
  const d = new Date(v + 'T00:00:00Z')
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? undefined : v
}

/** Both ends of a range, in order; none when either is no day. A range written backwards is read the right way round. */
function rangeOf(a: string | null, b: string | null): [string, string] | [undefined, undefined] {
  const x = dayOf(a)
  const y = dayOf(b)
  if (!x || !y) return [undefined, undefined]
  return x <= y ? [x, y] : [y, x]
}

/** A shared link has the periods it offers and nothing else: no dates from the address, and no comparison. */
function sharedView(v: ViewState): ViewState {
  return { ...v, period: sharePeriodOf(v.from && v.to ? null : v.period), from: undefined, to: undefined, compare: 'none', cfrom: undefined, cto: undefined, bucket: undefined, day: undefined }
}

export function readView(params: URLSearchParams): ViewState {
  const v = readAddress(params)
  return isShared() ? sharedView(v) : v
}

function readAddress(params: URLSearchParams): ViewState {
  const [from, to] = rangeOf(params.get('from'), params.get('to'))
  const [cfrom, cto] = rangeOf(params.get('cfrom'), params.get('cto'))
  const cmp = params.get('compare')
  return {
    period: from && to ? 'custom' : (params.get('period') ?? defaultPeriod),
    from,
    to,
    compare: compareOf(cmp, from && to ? 'custom' : (params.get('period') ?? defaultPeriod)),
    cfrom,
    cto,
    filters: params.getAll('f').flatMap((f) => parseFilterParam(f) ?? []),
    // 'compact' was this mode's name until it became Core; links people
    // already shared keep working.
    mode: params.get('mode') === 'full' ? 'full' : 'core',
    bucket: (['hour', 'day', 'week', 'month'] as const).find((b) => b === params.get('bucket')),
    metric: CHART_METRICS.find((m) => m === params.get('metric')),
    day: dayOf(params.get('day')),
    test: params.get('payments') === 'test',
    attr: params.get('attr') === 'first' ? 'first' : undefined,
    live: liveOf(params.get('view')),
    briefing: params.get('view') === 'briefing' || undefined,
    funnel: funnelOf(params.getAll('fs')),
    v: params.get('v')?.match(/^(story|explore)$/)?.[0],
    story: params.get('story')?.match(/^[a-z]{1,12}$/)?.[0],
    surge: params.get('sg')?.match(/^\d{9,11}$/) ? Number(params.get('sg')) : undefined,
    xp: params.get('x')?.match(/^[a-z]{2,12}$/)?.[0],
    xs: params.get('xs')?.match(/^[a-z]{2,12}$/)?.[0],
    xg: params.get('xg')?.slice(0, 200) || undefined,
    xw: params.get('xw') === '1' || undefined,
    xm: params.get('xm')?.match(/^\d{4}-\d{2}-\d{2}(T\d{2}:00)?$/)?.[0],
    xf: params.has('xf') ? params.getAll('xf').flatMap((f) => parseFilterParam(f) ?? []) : undefined,
  }
}

export function writeView(v: ViewState): string {
  const p = new URLSearchParams()
  if (v.briefing) p.set('view', 'briefing')
  else if (v.live) p.set('view', 'live')
  if (v.period === 'custom' && v.from && v.to) {
    p.set('from', v.from)
    p.set('to', v.to)
  } else if (v.period !== defaultPeriod) p.set('period', v.period)
  // Only what differs from the default is written: "none" on a preset period, anything but "none" on a custom range.
  if (!isShared() && v.compare !== compareOf(null, v.from && v.to ? 'custom' : v.period)) p.set('compare', v.compare)
  if (v.compare === 'custom' && v.cfrom && v.cto) {
    p.set('cfrom', v.cfrom)
    p.set('cto', v.cto)
  }
  for (const f of v.filters) p.append('f', filterParam(f))
  if (v.mode === 'full') p.set('mode', 'full')
  if (v.bucket) p.set('bucket', v.bucket)
  if (v.metric) p.set('metric', v.metric)
  if (v.attr) p.set('attr', v.attr)
  if (v.day) p.set('day', v.day)
  if (v.test) p.set('payments', 'test')
  for (const s of v.funnel ?? []) p.append('fs', `${s.kind}:${s.value}`)
  if (v.v) p.set('v', v.v)
  if (v.story) p.set('story', v.story)
  if (v.surge) p.set('sg', String(v.surge))
  if (v.xp) p.set('x', v.xp)
  if (v.xs) p.set('xs', v.xs)
  if (v.xg) p.set('xg', v.xg)
  if (v.xw) p.set('xw', '1')
  if (v.xm) p.set('xm', v.xm)
  for (const f of v.xf ?? []) p.append('xf', filterParam(f))
  // Data says so only when nothing else in the address does: a bare address
  // opens Live on a site with visits.
  if (v.live === false && p.size === 0) p.set('view', 'data')
  const s = p.toString()
  return s ? '?' + s : ''
}

// Which of Live and Data a dashboard opens in. A site that has had visits opens
// in Live when the address says nothing about the view: no ?view= and nothing
// else in it (a period, filters, Full, a day), which only Data has. A link with
// those, from a saved view or shared earlier, stays Data. A site with no visit
// yet keeps its install screen and Data.
export function wantsLive(view: ViewState, site: { last_event_at?: number }): boolean {
  if (view.live !== undefined) return view.live
  return !!site.last_event_at && writeView(view) === '' && !wantsBriefing()
}

/** Update part of the view; scrub moves replace history, everything else pushes. */
export function setView(patch: Partial<ViewState>, opts: { replace?: boolean } = {}) {
  const cur = readView(new URLSearchParams(location.search))
  // An address with a period, filters and so on is Data; if this change takes
  // the last of them out, it keeps saying Data.
  const data: Partial<ViewState> = cur.live === undefined && writeView(cur) !== '' ? { live: false } : {}
  // Moving to Live or Data leaves the briefing unless the change says otherwise.
  const leave: Partial<ViewState> = patch.live !== undefined && !('briefing' in patch) ? { briefing: undefined } : {}
  const merged = { ...cur, ...data, ...leave, ...patch }
  // Under Explore's panel the filters are the panel's own (xf): an address's f= is taken into it, so taking them off there takes them off for good.
  const next = merged.xp ? { ...merged, xf: merged.xf ?? merged.filters, filters: [] } : merged
  // An open settings section stays in the address (lib/settings.ts).
  const settings = new URLSearchParams(location.search).get('settings')
  const view = writeView(next)
  navigate(location.pathname + (settings ? view + (view ? '&' : '?') + 'settings=' + encodeURIComponent(settings) : view), { replace: opts.replace || Object.keys(patch).every((k) => k === 'day') })
}

/** The period, comparison, filters and panel put back to what a fresh page has: what Live is shown with, since it has none of them. */
export function plainView(): Partial<ViewState> {
  return { period: defaultPeriod, from: undefined, to: undefined, compare: compareOf(null, defaultPeriod), cfrom: undefined, cto: undefined, bucket: undefined, day: undefined, filters: [], xp: undefined, xf: undefined, xw: undefined, xm: undefined }
}

/** Where an address the old Data page made (?v=story, ?v=explore, Full) goes: the Briefing, and Explore for the ones that were its numbers. Null for any other address. */
export function oldAddressTarget(view: ViewState): ViewState | null {
  if (view.v === undefined && view.mode !== 'full') return null
  const opens = view.v === 'explore' || view.mode === 'full'
  return { ...view, v: undefined, mode: 'core', xp: view.xp ?? (opens ? 'overview' : undefined) }
}
