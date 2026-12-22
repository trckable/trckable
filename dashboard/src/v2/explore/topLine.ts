// The top line: the one change most worth saying, found from what the page already read. The server's insights carry
// their own floors on volume (server/internal/insights); the funnel's floors are here. Order: a funnel step that lost
// people, then the insights as conversion drop, source move, new referrer, top revenue. The first that clears its floor
// wins; nothing clearing it is no line, never a guess. Pure: topLine.test.ts.
import type { FunnelResult, Report } from '../../lib/api'
import { fmtPct } from '../../lib/format'
import { baseEnough } from '../../lib/thin'
import type { Insight } from '../../features/extras/extrasApi'
import { highlightRows } from '../../features/extras/highlightModel'
import { copy } from './topLineCopy'

/** People who reached the step a share is counted from, in each period, at least. */
export const FUNNEL_MIN_REACHED = 200
/** The share going on has to have fallen by this much of what it was, at least. */
export const FUNNEL_MIN_FALL = 0.3

export type TopKind = 'funnel' | 'conversion_drop' | 'source_move' | 'new_referrer' | 'top_revenue'

/** What a tap opens: the funnel's tab, or a filter on the page. */
export type TopOpen = { to: 'funnel' } | { to: 'filter'; dim: string; value: string }

export interface TopFinding {
  kind: TopKind
  text: string
  open: TopOpen
}

export interface TopInput {
  /** The page's report; its earlier period is what everything is told against. */
  report: Report | undefined
  /** What the server found for the period (up to four), unfiltered. */
  insights: Insight[] | undefined
  /** The funnel's steps now and in the period before, as the funnel card reads them. */
  funnel?: { now: FunnelResult[]; before: FunnelResult[] }
  /** A filter is on: the insights and the funnel ignore it, so they would not describe what the page shows. */
  filtered: boolean
  /** The moment the page is read at: with the report's zone, it says whether the period is still running. */
  now: Date
  /** Formats a sum of money in minor units (top revenue). */
  money: (minor: number) => string
}

const ORDER: TopKind[] = ['conversion_drop', 'source_move', 'new_referrer', 'top_revenue']

/** The funnel step that lost the most people, said against the period before: the step people stood at, and the share
 *  who went on from it now and before. A paid step is not one a share is counted into (it counts people tied to the
 *  steps before it, not every sale), and a step before that cannot be compared is skipped. */
export function funnelDrop(now: FunnelResult[], before: FunnelResult[]): { step: FunnelResult; now: number; was: number } | null {
  let best: { step: FunnelResult; now: number; was: number } | null = null
  for (let i = 1; i < now.length; i++) {
    const from = now[i - 1]
    const was = before[i - 1]
    if (now[i].kind === 'paid' || from.kind === 'paid') continue
    if (!was || !before[i] || before[i].kind !== now[i].kind || before[i].value !== now[i].value) continue
    if (from.visitors < FUNNEL_MIN_REACHED || was.visitors < FUNNEL_MIN_REACHED) continue
    const shareNow = now[i].visitors / from.visitors
    const shareWas = before[i].visitors / was.visitors
    // The small margin keeps a fall of exactly 30% a fall of 30% (0.19 * 0.7 is not exactly 0.133 in floating point).
    if (shareWas <= 0 || shareNow > shareWas * (1 - FUNNEL_MIN_FALL) + 1e-9) continue
    // The deepest fall wins; the earlier step when two fall the same.
    if (!best || shareNow / shareWas < best.now / best.was) best = { step: from, now: shareNow, was: shareWas }
  }
  return best
}

/** The date of an instant on the wall clock of a zone, YYYY-MM-DD. */
const dayIn = (at: Date, zone: string): string => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)

/** Whether the period still runs: it ends today or later in the site's own zone (a comparison with the year before or a chosen period does not change that). */
export const running = (r: Report, now: Date): boolean => r.to >= dayIn(now, r.timezone)

export function topLine(i: TopInput): TopFinding | null {
  const r = i.report
  // No earlier period (or one too thin to measure against), a filter on, or still loading: no line.
  if (!r || !r.previous || i.filtered || !i.insights || !baseEnough(r.previous.kpis.visitors)) return null
  // A period still running has its earlier one cut to the same stretch on the page, while the funnel reads whole days
  // before: not the same stretch, so the funnel says nothing then.
  if (!running(r, i.now) && i.funnel) {
    const d = funnelDrop(i.funnel.now, i.funnel.before)
    if (d) {
      const name = d.step.label || d.step.value
      return { kind: 'funnel', text: copy.funnelDrop(name, fmtPct(d.now), fmtPct(d.was)), open: { to: 'funnel' } }
    }
  }
  for (const kind of ORDER) {
    const found = i.insights.find((x) => x.kind === kind)
    if (!found) continue
    const row = highlightRows([found], i.money)[0]
    return { kind, text: row.text, open: { to: 'filter', dim: row.dim, value: row.value } }
  }
  return null
}
