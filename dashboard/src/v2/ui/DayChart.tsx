// The period's visitors as one line over a grid, with dates along the bottom and only the layers a person ticked: a soft
// band of its usual, the bars and faces of sales, the notes and the moments in one lane under the plot. The bucket still
// going ends the line dashed. Hovering reads one point in a card.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { copy } from '../briefing/copy'
import { Tip } from '../../charts/Tip'
import { niceStep } from '../briefing/geometry'
import type { ChartGeo } from '../../features/moments/marks'
import { useGlide } from './glide'
import { NoteMarks, firstData } from './ChartMarks'
import { OutcomeBars, OutcomeFaces } from './ChartOutcome'
import { useLabelLayout } from './labelLayout'
import { segments, stretch, type Pt } from './smooth'
import { LANE, LAYER_TOP, dayMonth, keepOf, type Clean } from './dayChartBits'
import { DownMarks } from './ChartRun'
import { useChartSize } from './useChartSize'
import type { ChartIn } from './dayChartTypes'
import { useCardHold } from './useCardHold'
import './chartLayer.css'

export type { ChartIn, ChartPoint, Down } from './dayChartTypes'
export { dayMonth, type Clean } from './dayChartBits'

export function HeroChart({ c, at, onAt, layer, clean }: { c: ChartIn; at: number | null; onAt: (i: number | null) => void; layer?: (g: ChartGeo) => ReactNode; clean: Clean }) {
  const { box, size } = useChartSize()
  const { W, H } = size
  const pick = clean.pick
  const how = useRef<'mouse' | 'touch' | 'key'>('mouse')
  const [touch, setTouch] = useState(false)
  const cardBox = useRef<HTMLDivElement>(null)
  const hold = useCardHold(cardBox, at, onAt)
  // A finger's pick stays until the next tap away from the chart and its card.
  useEffect(() => {
    if (at === null) return
    const away = (e: Event) => !(e.target as Element).closest('.xmo-card') && !box.current?.contains(e.target as Node) && onAt(null)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [box, clean, at, onAt])
  const ph = W < 500
  const bars = clean.revenue ? c.bars : undefined
  const faces = clean.payments ? c.faces : undefined
  const useBand = clean.usual && c.band
  const write = clean.axis ?? ((g: number) => (g >= 1000 ? `${g / 1000}k` : String(g)))
  // Room for the widest label of the axis: "$2.5K", or "CHF 2.5K".
  const widest = clean.axis ? write(Math.max(1, ...c.points.map((p) => p.raw))).length * 7 + 6 : 0
  const L = Math.max(36, widest)
  // The bars have an axis of their own at the right, except on a phone, which draws them without one.
  const Rr = ph ? 10 : 10 + (bars ? 38 : 0)
  const T = 12
  const lanePx = !clean.notes && !clean.moment ? 0 : LANE
  const B = H - 22 - lanePx
  const lane = B + lanePx / 2
  const span = Math.max(1, ph ? c.full : c.span)
  const X = (i: number) => L + ((W - L - Rr) * (i + 0.5)) / span
  const edge = (i: number) => L + ((W - L - Rr) * i) / span
  // The line glides from the last period's to this one's.
  const gv = useGlide('chart:v', c.points.map((p) => p.v))
  const pts = c.points.map((p, i) => ({ ...p, v: gv[i] ?? p.v }))
  const f0 = /* before the first visit: no line */ firstData(c.bucket, c.points.map((p) => p.v), clean.people)
  const drawn = pts.slice(f0)
  // The usual of each bucket of the period (the hours still to come too) as a band; a bucket with no usual to speak of has none.
  const usual = c.usual.flatMap((u, i) => (u && useBand && i >= f0 && i < span && u.hi >= 1 ? [{ i, lo: u.lo, hi: u.hi }] : []))
  const banded = usual.length > 1
  const top = Math.max(1, ...drawn.map((p) => p.v))
  const mx = Math.max(top, Math.min(2 * top, ...(banded ? [Math.max(...usual.map((p) => p.hi))] : [0]))) * 1.15
  const Y = (v: number) => B - ((B - T) * v) / mx
  const step = niceStep(mx)
  const grid: number[] = []
  for (let g = 0; g < mx; g += step) if (!g || write(g) !== write(0)) grid.push(g) // no sale at all: one $0, not a second for a cent
  const fill = `chf${useId().replace(/\W/g, '')}`
  const each = Math.max(1, Math.ceil(c.points.length / (ph ? 4 : 6)))
  const ticks = c.points.filter((p) => p.i % each === 0 && clean.dates[p.i]).map((p) => ({ i: p.i, tick: c.bucket === 'hour' && c.points.length <= 24 ? p.name : dayMonth(clean.dates[p.i]) }))
  const indexAt = (e: { clientX: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    const raw = Math.floor(((x - L) / (W - L - Rr)) * span)
    // A finger just past either end still means the first or the last point.
    const near = x > L - W * 0.05 && x < W - Rr + W * 0.05
    const i = near ? Math.max(0, Math.min(span - 1, raw)) : raw
    return i >= 0 && i < pts.length ? i : null
  }
  const geo: Pt[] = drawn.map((p) => [X(p.i), Y(p.v)])
  const segs = segments(geo)
  const line = geo.length ? stretch(geo, segs, 0, geo.length - 1) : ''
  // The bucket still going ends the line dashed.
  const dashed = c.live && geo.length > 2
  const solid = dashed ? stretch(geo, segs, 0, geo.length - 2) : line
  const tail = dashed ? stretch(geo, segs, geo.length - 2, geo.length - 1) : ''
  const hiLine: Pt[] = usual.map((p) => [X(p.i), Y(Math.min(p.hi, mx))])
  const loLine = usual.map((p): Pt => [X(p.i), Y(p.lo)]).reverse()
  const bandPath = banded ? `${stretch(hiLine, segments(hiLine), 0, hiLine.length - 1)}L${loLine[0][0]},${loLine[0][1]}${segments(loLine).join('')}Z` : ''
  const usualAt = hiLine[hiLine.length - 1]
  useLabelLayout({ pts: geo })
  const chart = (
    <svg
      ref={box}
      className="chart"
      id="chart"
      preserveAspectRatio="none"
      viewBox={`0 0 ${W} ${H}`}
      tabIndex={pick ? 0 : undefined}
      data-open={pick && at !== null && pick.can(at) ? '' : undefined}
      onPointerMove={(e) => {
        how.current = e.pointerType === 'touch' ? 'touch' : 'mouse'
        if (pick && how.current === 'mouse') hold.move(indexAt(e), { x: e.clientX, y: e.clientY })
        else onAt(indexAt(e))
      }}
      onPointerDown={(e) => {
        how.current = e.pointerType === 'touch' ? 'touch' : 'mouse'
        setTouch(how.current === 'touch')
        hold.read(indexAt(e))
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return // a finger lifted: the point stays until the next tap elsewhere
        if (pick) hold.leave()
        else onAt(null)
      }}
      onClick={pick ? () => at !== null && how.current === 'mouse' && pick.can(at) && pick.open(at) : undefined}
      onKeyDown={pick ? (e) => {
        how.current = 'key'
        const to = ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number | undefined>)[e.key] ?? 0
        if (to) {
          e.preventDefault()
          onAt(Math.max(0, Math.min(pts.length - 1, (at ?? (to > 0 ? -1 : pts.length)) + to)))
        } else if (e.key === 'Enter' && at !== null && pick.can(at)) pick.open(at)
        else if (e.key === 'Escape') onAt(null)
      } : undefined}
      onBlur={pick ? () => how.current === 'key' && onAt(null) : undefined}
    >
      {grid.map((g) => (
        <g key={g}>
          <line x1={L} x2={W - Rr} y1={Y(g)} y2={Y(g)} stroke="var(--mk-grid)" strokeDasharray={g ? '2 5' : undefined} />
          <text x={0} y={Y(g) + 4} fill="var(--mk-axis)" fontSize="12">
            {write(g)}
          </text>
        </g>
      ))}
      {bars && <OutcomeBars bars={bars} g={{ X, T, B, L, W, Rr, span, axis: !ph }} />}
      {banded && (
        <>
          <path className="chusual" d={bandPath} fill="var(--mk-text)" fillOpacity=".08" />
          <text className="lbl lbl-halo" data-lbl="5" x={usualAt[0] - 2} y={usualAt[1] - 4} textAnchor="end" fill="var(--mk-axis)" fontSize="11">{copy.usualTag}</text>
        </>
      )}
      <DownMarks downs={c.downs} edge={edge} B={B} />
      {drawn.length > 0 && (
        <g>
          <defs>
            <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--mk-lime)" stopOpacity=".16" />
              <stop offset="1" stopColor="var(--mk-lime)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L${geo[geo.length - 1][0]},${B} L${geo[0][0]},${B} Z`} fill={`url(#${fill})`} />
          <path d={solid} fill="none" stroke="var(--mk-lime)" strokeWidth="2" strokeLinecap="round" />
          {dashed && <path d={tail} fill="none" stroke="var(--mk-lime)" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" />}
        </g>
      )}
      {faces && <OutcomeFaces faces={faces} id={fill} X={X} Y={(i) => (pts[i] ? Y(pts[i].v) : null)} top={T} gap={ph ? 22 : 28} keep={keepOf(usualAt)} />}
      {clean.notes && <NoteMarks notes={c.notes} X={X} cy={lane} />}
      {ticks.map((p) => (
        <text key={p.i} x={ph ? Math.max(20, Math.min(W - 20, X(p.i))) : X(p.i)} y={B + lanePx + 17} fill="var(--mk-axis)" fontSize="12" textAnchor="middle">
          {p.tick}
        </text>
      ))}
      {at !== null && pts[at] && (
        <>
          <line x1={X(pts[at].i)} x2={X(pts[at].i)} y1={T} y2={B} stroke="var(--mk-text)" strokeOpacity=".35" />
          <circle cx={X(pts[at].i)} cy={Y(pts[at].v)} r="4" fill="var(--mk-text)" />
        </>
      )}
    </svg>
  )
  // The point under the pointer, read out next to it in the page's own card.
  const hover = at !== null ? pts[at] : undefined
  const body = at !== null && (
    <div ref={cardBox} className="xmo-hold" data-held={hold.held || undefined} onPointerEnter={hold.enter} onPointerLeave={(e) => e.pointerType !== 'touch' && hold.leave()}>
      {clean.card(at, { touch })}
    </div>
  )
  const tip = <Tip width={W} under={H} at={hover ? { x: X(hover.i), y: Y(hover.v), body } : null} />
  if (!layer) return <>{chart}{tip}</>
  return (
    <div className="chlay">
      {chart}
      {tip}
      <div className="chlay-in">{layer({ x: X, y: (v: number) => Y(v) - LAYER_TOP, vals: pts.map((p) => p.v), w: W, top: T - LAYER_TOP, lane: lane - LAYER_TOP })}</div>
    </div>
  )
}
