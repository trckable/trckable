// The chart of the one page: the Briefing's own chart, drawn clean (one line, a grid, dates), for the number chosen. What
// else it can show (revenue, payments, the usual range, notes and mentions) is ticked from one small menu, off until then.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Layers as LayersIcon } from 'lucide-react'
import type { Point, Report } from '../../../lib/api'
import { isShared } from '../../../lib/me'
import { ChartBlock } from '../../briefing/ChartBlock'
import { useBriefingChart } from '../../briefing/useBriefingChart'
import type { ChartIn } from '../../ui/DayChart'
import { siteNow } from '../../briefing/chart'
import { MomentCard } from '../MomentCard'
import { labelOf, type Facts } from '../momentPoint'
import { indexOfMoment, neighbour, openMoment, stepMoment } from '../momentOpen'
import { clicks } from '../pointer'
import { XMenu, XMi } from '../../ui/XMenu'
import type { XCtx } from '../ctx'
import { axisOf, type NumberKey } from '../data/onePage'
import { LAYERS, offeredLayers, recallLayers, rememberLayers, type Layers } from '../chartLayers'
import { copy as words } from '../onePageCopy'

const MomentWindow = lazy(() => import('../MomentWindow').then((m) => ({ default: m.MomentWindow })))

/** The line of another number than people: the same points, each at that number's value. */
function lineOf(c: ChartIn, vals: number[]): ChartIn {
  return {
    ...c,
    points: c.points.map((p, i) => ({ ...p, v: vals[i] ?? 0, raw: vals[i] ?? 0, lo: 0, hi: 0, st: '', was: null, delta: null })),
    compare: null,
    band: false,
    usual: [],
    started: undefined,
    bars: undefined,
    faces: undefined,
  }
}

/** A bucket's value of the chosen number. */
function valueOf(metric: NumberKey, p: Point): number {
  if (metric === 'money') return p.revenue ?? 0
  if (metric === 'signups') return p.signups ?? 0
  return (p.bounce_rate ?? 0) * 100
}

/** Picking a point (a click, a tap then its button, Enter) opens its window; a shared link's server cannot answer for one point, so there the hover only reads. */
export default function OneChart({ x, report, metric, notes }: { x: XCtx; report: Report; metric: NumberKey; notes: { day: string; text: string }[] }) {
  const [layers, setLayers] = useState<Layers>(recallLayers)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const { view, site, query } = x
  const ask = { ...query }
  delete ask.limit
  const b = useBriefingChart({ site, report, period: view.period, compare: view.compare, range: { from: query.from, to: query.to }, bucket: view.bucket, ask, notes, money: x.money, on: true, plain: x.filters.length > 0 })
  if (!b || !b.ready) return null
  const people = metric === 'people'
  const chart = people ? b.chart : lineOf(b.chart, b.series.map((p) => valueOf(metric, p)))
  const offered = offeredLayers({ shared: isShared(), money: b.chart.bars?.kind === 'revenue', payments: b.chart.bars?.kind === 'revenue' && !!b.chart.faces?.length, usual: people && b.chart.band, notes: notes.length > 0 || !!site.mentions, moneyLine: !people })
  const toggle = (l: (typeof LAYERS)[number]) => {
    const next = { ...layers, [l]: !layers[l] }
    setLayers(next)
    rememberLayers(next)
  }
  const on = Object.fromEntries(LAYERS.map((l) => [l, layers[l] && offered.includes(l)])) as Layers
  // The card reads what is loaded: never a request. Money is left out for a share link.
  const money = isShared() ? null : x.money
  const facts = (i: number): Facts => {
    const p = b.series[i]
    const c = b.chart.points[i]
    const compare = b.chart.compare
    const u = b.chart.usual[i]
    return {
      label: labelOf(b.bucket, p.t, b.series.length),
      people: c.raw,
      before: compare && c.was !== null ? { name: compare.name, was: c.was, delta: c.delta } : null,
      usual: !compare && b.chart.band && u && u.hi >= 1 ? u : null,
      signups: p.signups ?? 0,
      money: p.revenue ?? 0,
      lead: metric,
      leave: p.bounce_rate ?? 0,
    }
  }
  const can = (i: number) => !!b.series[i] && (b.chart.points[i]?.raw ?? 0) > 0
  const offer = !isShared()
  const openPoint = (i: number) => openMoment(b.bucket, b.series[i].t)
  const now = siteNow(site.timezone || 'UTC')
  const moment = offer ? indexOfMoment(b.series, b.bucket, view.xm, now) : -1
  const go = (i: number) => stepMoment(b.bucket, b.series[i].t)
  const card = (i: number, how: { touch: boolean }) => (
    <MomentCard facts={facts(i)} money={money} open={offer && can(i) && (how.touch || clicks()) ? { touch: how.touch, run: () => openPoint(i) } : null} />
  )
  return (
    <div className="xop-plot" data-layers={LAYERS.filter((l) => on[l]).join(' ')}>
      {offered.length > 0 && (
        <div className="xop-opts" ref={box}>
          <XMenu
            id="chart"
            cls="r"
            open={open}
            label={words.chart.show}
            button={
              <button type="button" className="xb xop-optbtn" aria-label={words.chart.show} title={words.chart.show} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
                <LayersIcon size={16} aria-hidden="true" />
              </button>
            }
          >
            {offered.map((l) => (
              <XMi key={l} checkbox on={layers[l]} data={{ 'data-layer': l }} name={words.chart[l]} onClick={() => toggle(l)} />
            ))}
          </XMenu>
        </div>
      )}
      <div className="xop-plotmain">
      <ChartBlock
        site={site}
        range={{ from: query.from, to: query.to }}
        chart={chart}
        at={at}
        onAt={setAt}
        series={b.series}
        bucket={b.bucket}
        money={x.money}
        record={null}
        down={b.down}
        clean={{ ...on, axis: axisOf(metric, report.current.money), moment: !!view.surge, dates: b.series.map((p) => p.t), people: b.series.map((p) => p.visitors), card, pick: offer ? { can, open: openPoint } : undefined }}
      />
      </div>
      {moment >= 0 && (
        <Suspense fallback={null}>
          <MomentWindow x={x} bucket={b.bucket} series={b.series} at={moment} against={facts(moment).before} before={neighbour(b.series, moment, -1, now)} after={neighbour(b.series, moment, 1, now)} onStep={go} />
        </Suspense>
      )}
    </div>
  )
}
