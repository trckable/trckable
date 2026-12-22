// The window of a picked moment of the chart: who those people were, in four short lists, for exactly that hour, day,
// week or month. One request per open and per step (never on hover); the page's filters apply and are named.
// The frame is the details window's own (DetailsShell).
import { useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cachedReport, type Bucket, type Point, type Report } from '../../lib/api'
import { fmtInt } from '../../lib/format'
import { copy as words } from './detailsCopy'
import { DetailsShell } from './DetailsWindow'
import type { XCtx } from './ctx'
import { keyOf, nameOf } from './filters'
import { useLoad, type Loaded } from './data/useLoad'
import { signed } from '../briefing/compare'
import { Spark } from '../ui/KpiCard'
import type { Facts } from './momentPoint'
import type { Tone } from './types'
import { SummaryCards, type SumItem } from '../ui/SummaryCards'
import { MomentLists, type MomentState } from './MomentLists'
import { copy } from './momentCopy'
import { closeMoment, momentQuery, narrowToMoment, spanOf, titleOfMoment } from './momentOpen'
import './moment.css'

interface Props {
  x: XCtx
  bucket: Bucket
  series: Point[]
  /** The same point of the period before, where the page compares. */
  against: Facts['before']
  /** The point shown, and the points a step lands on (-1: none). */
  at: number
  before: number
  after: number
  /** Where a step moves: the window stays, the address says which point. */
  onStep: (i: number) => void
}

/** What the lists are shown with while the report loads, fails or is in. */
function stateOf(got: Loaded<Report>): MomentState {
  if (got.state === 'ok') return { state: 'ready', report: got.data }
  if (got.state === 'error') return { state: 'error', message: got.message, retry: got.retry }
  return { state: 'loading' }
}

/** The point a key steps to (-1: this key does not step, or there is no such point). */
function stepOf(key: string, before: number, after: number): number {
  if (key === 'ArrowLeft') return before
  return key === 'ArrowRight' ? after : -1
}

function toneOf(change: number): Tone {
  if (change === 0) return ''
  return change > 0 ? 'up' : 'dn'
}

/** The period's line, small, and where this moment stands on it. */
function Around({ vals, at }: { vals: number[]; at: number }) {
  return (
    <span className="xmo-around">
      <Spark vals={vals} h={40} />
      <i style={{ left: `${(at / Math.max(1, vals.length - 1)) * 100}%` }} />
    </span>
  )
}

export function MomentWindow({ x, bucket, series, at, against, before, after, onStep }: Props) {
  const p = series[at]
  const range = { from: x.query.from, to: x.query.to }
  const span = spanOf(bucket, p.t, range)
  const q = momentQuery(x.query, bucket, p.t, range, x.filters)
  const key = ['moment', x.site.id, q.from, q.to, q.hour ?? '', keyOf(x.filters), q.testPayments, q.attr].join('|')
  const got = useLoad<Report>(key, (signal) => cachedReport(x.site.id, q, undefined, signal), true)
  const state = stateOf(got)

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as HTMLElement | null)?.closest('input, textarea, select')) return
      const to = stepOf(e.key, before, after)
      if (to < 0) return
      e.preventDefault()
      onStep(to)
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [before, after, onStep])

  // The numbers are the chart's own point, so the window never says another number than the chart (a very busy site's points are estimates).
  // Each number over its own line of the whole period, with this moment marked on it.
  const line = (of: (p: Point) => number) => <Around vals={series.map(of)} at={at} />
  const change = against?.delta ?? null
  const was = against ? `${against.name} ${fmtInt(against.was)}` : ''
  const numbers: SumItem[] = [{
    key: 'people',
    data: 'people',
    label: copy.nums.people,
    val: fmtInt(p.visitors),
    ...(change === null ? {} : { tag: signed(change).replace('-', '−'), tone: toneOf(change), subTitle: was }),
    chart: line((s) => s.visitors),
  }]
  if ((p.signups ?? 0) > 0) numbers.push({ key: 'signups', data: 'signups', label: copy.nums.signups, val: fmtInt(p.signups ?? 0), chart: line((s) => s.signups ?? 0) })
  if ((p.revenue ?? 0) > 0) numbers.push({ key: 'money', data: 'money', label: copy.nums.money, val: x.money(p.revenue ?? 0), chart: line((s) => s.revenue ?? 0), color: 'var(--x-amber)' })
  const step = (dir: 'prev' | 'next', to: number) => (
    <button key={dir} type="button" className="xb xmo-step" data-xmo-step={dir} aria-label={copy[dir]} title={copy[dir]} disabled={to < 0} onClick={() => onStep(to)}>
      {dir === 'prev' ? <ChevronLeft size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
    </button>
  )
  return (
    <DetailsShell
      title={titleOfMoment(bucket, p.t)}
      onClose={closeMoment}
      tab="moment"
      tools={<div className="xmo-steps">{step('prev', before)}{step('next', after)}</div>}
    >
      {x.filters.length > 0 && (
        <p className="xdw-note mk-quiet" data-xdetails-filters>
          {words.filtered(nameOf(x.filters, x.options))}
        </p>
      )}
      <div className="xmo-nums"><SummaryCards items={numbers} plain /></div>
      <MomentLists of={state} money={x.money} />
      {bucket !== 'hour' && (
        <button type="button" className="xb xmo-only" data-xmo-only onClick={() => narrowToMoment(span)}>
          {copy.only(copy.spans[bucket])}
        </button>
      )}
    </DetailsShell>
  )
}
