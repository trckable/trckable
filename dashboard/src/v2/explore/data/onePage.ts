// The one page's numbers: People, Signed up, Money and One page only, each with its line per day and its change against
// the period before. A number the site has no data for is left out, never a zero. Pure: onePage.test.ts.
import type { Report } from '../../../lib/api'
import { fmtInt, fmtMoneyAxis, fmtPct } from '../../../lib/format'
import { baseEnough, tooFew } from '../../../lib/thin'
import type { Customer } from '../../../features/extras/extrasApi'
import { copy } from '../copy'
import { copy as words } from '../onePageCopy'
import type { Funnel, Row, Search, Tab, Tone } from '../types'
import { mapTable } from './mapReport'
import { changeOf } from './stats'

export type NumberKey = 'people' | 'signups' | 'money' | 'leave'

export interface Num {
  key: NumberKey
  icon: string
  label: string
  val: string
  tag: string
  tone: Tone
  /** The line per day of the period, and of the one before; empty where the report has none for this number. */
  series: number[]
  was: number[]
}

export function mapNumbers(r: Report, o: { money?: (minor: number) => string; off?: boolean }): Num[] {
  const cur = r.current
  const prev = r.previous
  const base = !o.off && !!prev && baseEnough(prev.kpis.visitors)
  const change = (v: number, was: number | undefined) => (base ? changeOf(v, was, copy.asBefore) : { tag: '', tone: '' as Tone })
  const line = (pick: (p: NonNullable<Report['current']['series']>[number]) => number | undefined) => (cur.series ?? []).flatMap((p) => pick(p) ?? [])
  const wasLine = (pick: (p: NonNullable<Report['current']['series']>[number]) => number | undefined) => (o.off ? [] : (prev?.series ?? r.previous_series ?? []).flatMap((p) => pick(p) ?? []))
  const out: Num[] = [{ key: 'people', icon: 'people', label: copy.people, val: fmtInt(cur.kpis.visitors), ...change(cur.kpis.visitors, prev?.kpis.visitors), series: line((p) => p.visitors), was: wasLine((p) => p.visitors) }]
  if (cur.signup) out.push({ key: 'signups', icon: 'goal', label: words.signups, val: fmtInt(cur.signup.visitors), ...change(cur.signup.visitors, prev?.signup?.visitors), series: line((p) => p.signups ?? 0), was: wasLine((p) => p.signups ?? 0) })
  if (cur.money && o.money) out.push({ key: 'money', icon: 'sales', label: copy.kc.money, val: o.money(cur.money.revenue), ...change(cur.money.revenue, prev?.money?.revenue), series: line((p) => p.revenue ?? 0), was: wasLine((p) => p.revenue ?? 0) })
  if (!tooFew(cur.kpis.sessions)) out.push({ key: 'leave', icon: 'leave', label: copy.kc.leave, val: fmtPct(cur.kpis.bounce_rate), ...change(cur.kpis.bounce_rate, prev?.kpis.bounce_rate), tone: lowerIsBetter(cur.kpis.bounce_rate, prev?.kpis.bounce_rate, base), series: line((p) => p.bounce_rate), was: wasLine((p) => p.bounce_rate) })
  return out
}

/** One page only: fewer is the good way, so a rise reads as down. */
function lowerIsBetter(now: number, was: number | undefined, base: boolean): Tone {
  const c = changeOf(now, was, '', true)
  return base ? c.tone : ''
}

/** Rows a card shows. */
export const CARD_ROWS = 5

export interface OneRow {
  key: string
  name: string
  /** The width of the bar behind the name, 0 to 1, and what stands on the right. */
  bar: number
  shown: string
  /** The filter a tap sets; none where the row cannot tell visits apart (Google's searches). */
  pick?: { dim: string; value: string }
  /** The table's row, for the mark before its name (a flag, a browser's logo). */
  row?: Row
}

const host = (v: string) => v.replace(/^www\./, '')

/** The tables whose rows only read in the old pages but can narrow the one page. */
const PICK_DIM: Partial<Record<Tab, string>> = { browsers: 'browser' }

/** A referring site's filter: a visit without one is Direct, which only the channel can say. */
const referrerPick = (value: string) => (value ? { dim: 'referrer', value } : { dim: 'channel', value: 'Direct' })

/** What a tapped row of a table sets: nothing where the table's rows only read. */
function pickOf(dim: string | undefined, value: string): OneRow['pick'] {
  if (!dim) return undefined
  return dim === 'referrer' ? referrerPick(value) : { dim, value }
}

function bars(list: { key: string; name: string; v: number; shown: string; pick?: OneRow['pick']; row?: Row }[], limit = CARD_ROWS): OneRow[] {
  const max = Math.max(1, ...list.map((r) => r.v))
  return list.slice(0, limit).map(({ v, ...r }) => ({ ...r, bar: v / max }))
}

/** The rows of a tab that reads the report: the report's tables, the goals and the money by source. */
export function reportRows(tab: Tab, r: Report, money: (minor: number) => string, limit = CARD_ROWS): OneRow[] {
  if (tab === 'goals')
    return bars([...(r.current.goals ?? [])].filter((g) => g.visitors > 0).sort((a, b) => b.visitors - a.visitors).map((g) => ({ key: g.value, name: g.label || g.value, v: g.visitors, shown: fmtInt(g.visitors), pick: { dim: 'goal', value: g.value } })), limit)
  if (tab === 'earners') {
    const list = (r.current.revenue_dims?.referrer ?? []).filter((x) => (x.revenue ?? 0) > 0).sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0))
    return bars(list.map((x) => ({ key: x.value, name: host(x.value) || copy.direct, v: x.revenue ?? 0, shown: money(x.revenue ?? 0), pick: referrerPick(x.value), row: { val: x.value, name: host(x.value), v: x.revenue ?? 0, c: 0, st: '' } })), limit)
  }
  const t = mapTable(tab, r)
  const dim = t.dim ?? PICK_DIM[tab]
  return bars(t.rows.filter((x) => x.v > 0).map((x) => ({ key: x.val, name: x.name, v: x.v, shown: fmtInt(x.v), pick: pickOf(dim, x.val), row: x })), limit)
}

/** The funnel's steps as rows: each step's people out of the first step's. */
export function funnelRows(f: Funnel): OneRow[] {
  const top = f.steps[0]?.v ?? 0
  if (f.steps.length < 2 || top <= 0) return []
  return f.steps.map((s) => ({ key: s.name, name: s.name, bar: s.v / top, shown: fmtPct(s.v / top) }))
}

/** Google's searches as rows: their clicks. */
export function searchRows(s: Search): OneRow[] {
  const max = Math.max(1, ...s.queries.map((q) => q.clicks))
  return s.queries.slice(0, CARD_ROWS).map((q) => ({ key: q.name, name: q.name, bar: q.clicks / max, shown: fmtInt(q.clicks) }))
}

/** The customers who paid most: each by the name `nameOf` gives, their total on the right. A tap opens the customer, so no filter. */
export function customerRows(list: Customer[], money: (minor: number) => string, nameOf: (c: Customer) => string, limit = CARD_ROWS): OneRow[] {
  return bars([...list].filter((c) => c.spent > 0).sort((a, b) => b.spent - a.spent).map((c) => ({ key: c.id, name: nameOf(c), v: c.spent, shown: money(c.spent) })), limit)
}

/** How the axis writes the chosen number: people and signups are counts, the rest say what they are. */
export function axisOf(metric: NumberKey, m: Report['current']['money']) {
  if (metric === 'money' && m) return (n: number) => fmtMoneyAxis(n, m.currency, m.exponent)
  if (metric === 'leave') return (n: number) => fmtPct(n / 100)
  return undefined
}
