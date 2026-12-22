// The chart of the one page: the Briefing's own chart, drawn clean (one line, a grid, dates), for the number chosen. What
// else it can show (revenue, payments, the usual range, notes and mentions) is ticked from one small menu, off until then.
import { useEffect, useRef, useState } from 'react'
import { Layers as LayersIcon } from 'lucide-react'
import type { Point, Report } from '../../../lib/api'
import { fmtPct } from '../../../lib/format'
import { isShared } from '../../../lib/me'
import { ChartBlock } from '../../briefing/ChartBlock'
import { useBriefingChart } from '../../briefing/useBriefingChart'
import type { ChartIn } from '../../ui/DayChart'
import { XMenu, XMi } from '../../ui/XMenu'
import type { XCtx } from '../ctx'
import type { NumberKey } from '../data/onePage'
import { LAYERS, offeredLayers, recallLayers, rememberLayers, type Layers } from '../chartLayers'
import { copy as words } from '../onePageCopy'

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
  const read = (() => {
    if (metric === 'money') return (v: number) => x.money(v)
    return metric === 'leave' ? (v: number) => fmtPct(v / 100) : undefined
  })()
  return (
    <div className="xop-plot" data-layers={LAYERS.filter((l) => on[l]).join(' ')}>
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
        clean={{ ...on, dates: b.series.map((p) => p.t), read }}
      />
      </div>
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
    </div>
  )
}
