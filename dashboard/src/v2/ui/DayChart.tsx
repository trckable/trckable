// The period's visitors drawn the way the walkthrough draws it: a grey line over a soft band of its usual, lit where it
// rose above the band (and red where it fell under), a pill where the run outside it began, the hours still to come
// shaded, and a dot that pulses at "now". Everything that happened at a time (notes, sales, outages, the moments) sits in
// one lane under the plot. The line never runs into hours that have not happened. Hovering reads one point in the line above.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { copy } from '../briefing/copy'
import { capital, readOf } from '../briefing/compare'
import { Tip } from '../../charts/Tip'
import { beforeName } from './beforeName'
import { niceStep } from '../briefing/geometry'
import type { ChartGeo } from '../../features/moments/marks'
import { useGlide } from './glide'
import { FutureHatch } from './FutureHatch'
import { NoteMarks, firstData } from './ChartMarks'
import { OutcomeBars, OutcomeFaces, OutcomeKey } from './ChartOutcome'
import { useLabelLayout } from './labelLayout'
import { segments, stretch, type Pt } from './smooth'
import { DOT, LANE, LAYER_TOP, dayMonth, keepOf, type Clean } from './dayChartBits'
import { DownMarks, RunPill } from './ChartRun'
import { useChartSize } from './useChartSize'
import type { ChartIn, ChartPoint } from './dayChartTypes'
import { useCardHold } from './useCardHold'
import './chartLayer.css'

export type { ChartIn, ChartPoint, Down } from './dayChartTypes'
export { dayMonth, type Clean } from './dayChartBits'

export function HeroChart({ c, at, onAt, layer, clean }: { c: ChartIn; at: number | null; onAt: (i: number | null) => void; layer?: (g: ChartGeo) => ReactNode; clean?: Clean }) {
  const { box, size } = useChartSize()
  const { W, H } = size
  const pick = clean?.pick
  const how = useRef<'mouse' | 'touch' | 'key'>('mouse')
  const [touch, setTouch] = useState(false)
  const cardBox = useRef<HTMLDivElement>(null)
  const hold = useCardHold(cardBox, at, onAt)
  // A finger's pick stays until the next tap away from the chart and its card.
  useEffect(() => {
    if (!clean || at === null) return
    const away = (e: Event) => !(e.target as Element).closest('.xmo-card') && !box.current?.contains(e.target as Node) && onAt(null)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [box, clean, at, onAt])
  const ph = W < 500
  const bars = clean && !clean.revenue ? undefined : c.bars
  const faces = clean && !clean.payments ? undefined : c.faces
  const useBand = (!clean || clean.usual) && c.band
  const write = clean?.axis ?? ((g: number) => (g >= 1000 ? `${g / 1000}k` : String(g)))
  // Room for the widest label of the axis: "$2.5K", or "CHF 2.5K".
  const widest = clean?.axis ? write(Math.max(1, ...c.points.map((p) => p.raw))).length * 7 + 6 : 0
  const L = clean || !ph ? Math.max(36, widest) : 8
  // The bars have an axis of their own at the right, except on a phone, which draws them without one.
  let Rr = 10 + (bars ? 38 : 0)
  if (ph) Rr = clean ? 10 : 8
  // The plot starts under the pill that says where the run outside the usual began, and ends over the lane of markers.
  let T = ph ? 28 : 34
  if (clean) T = 12
  const lanePx = clean && !clean.notes && !clean.moment ? 0 : LANE
  const B = H - 22 - lanePx
  const lane = B + lanePx / 2
  const span = Math.max(1, ph ? c.full : c.span)
  const X = (i: number) => L + ((W - L - Rr) * (i + 0.5)) / span
  const edge = (i: number) => L + ((W - L - Rr) * i) / span
  // The line glides from the last period's to this one's; the period before's follows it.
  const gv = useGlide('chart:v', c.points.map((p) => p.v))
  const gp = useGlide('chart:was', (c.compare?.vals ?? []).slice(0, span))
  const pts = c.points.map((p, i) => ({ ...p, v: gv[i] ?? p.v }))
  // A bucket is only called up or down where the site has a usual for it: while that is still being learned the line stays plain.
  const judged = (p: ChartPoint) => (!clean && c.band && (c.usual[p.i]?.hi ?? 0) >= 1 ? p.st : '')
  const f0 = /* before the first visit: shade only, no line, no comparison */ firstData(c.bucket, c.points.map((p) => p.v), clean?.people)
  const drawn = pts.slice(f0)
  // The usual of each bucket of the period (the hours still to come too) as a band; a bucket with no usual to speak of has none, and only a chart with no band at all draws the period before as a line.
  const usual = c.usual.flatMap((u, i) => (u && useBand && i >= f0 && i < span && u.hi >= 1 ? [{ i, lo: u.lo, hi: u.hi }] : []))
  const banded = usual.length > 1
  const before = !clean && c.compare && !banded ? gp.map((v, i) => ({ i, v })).slice(f0) : []
  const top = Math.max(1, ...drawn.map((p) => p.v), ...before.map((p) => p.v))
  const mx = Math.max(top, Math.min(2 * top, ...(banded ? [Math.max(...usual.map((p) => p.hi))] : [0]))) * 1.15
  const Y = (v: number) => B - ((B - T) * v) / mx
  const step = niceStep(mx)
  const grid: number[] = []
  for (let g = 0; g < mx; g += step) if (!g || write(g) !== write(0)) grid.push(g) // no sale at all: one $0, not a second for a cent
  const fill = `chf${useId().replace(/\W/g, '')}`
  const last = pts[pts.length - 1]
  const nowEdge = c.live ? edge(Math.min(c.elapsed, span)) : edge(span)
  const every = Math.max(1, Math.ceil(span / (ph ? 3 : 7)))
  const run = !clean && c.started && c.started.i >= f0 && pts[c.started.i] ? { p: pts[c.started.i], text: ph ? c.started.when : (c.started.down ? copy.downSince : copy.started)(c.started.when), dir: c.started.dir } : null
  const pillW = run ? Math.round(run.text.length * 6.8 + 18) : 0
  const pill = { w: pillW, h: 18, y: 4, x: run ? Math.max(L, Math.min(X(run.p.i) - pillW / 2, W - Rr - pillW)) : 0 }
  const each = Math.max(1, Math.ceil(c.points.length / (ph ? 4 : 6)))
  const ticks = clean
    ? c.points.filter((p) => p.i % each === 0 && clean.dates[p.i]).map((p) => ({ i: p.i, tick: c.bucket === 'hour' && c.points.length <= 24 ? p.name : dayMonth(clean.dates[p.i]) }))
    : c.axis.filter((p) => p.i < span && p.tick && p.i % every === 0)
  const indexAt = (e: { clientX: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    const raw = Math.floor(((x - L) / (W - L - Rr)) * span)
    // A finger just past either end still means the first or the last point.
    const near = clean && x > L - W * 0.05 && x < W - Rr + W * 0.05
    const i = near ? Math.max(0, Math.min(span - 1, raw)) : raw
    return i >= 0 && i < pts.length ? i : null
  }
  const geo: Pt[] = drawn.map((p) => [X(p.i), Y(p.v)])
  const segs = segments(geo)
  const line = geo.length ? stretch(geo, segs, 0, geo.length - 1) : ''
  // The bucket still going ends the line dashed.
  const dashed = clean && c.live && geo.length > 2
  const solid = dashed ? stretch(geo, segs, 0, geo.length - 2) : line
  const tail = dashed ? stretch(geo, segs, geo.length - 2, geo.length - 1) : ''
  const was: Pt[] = before.map((p) => [X(p.i), Y(p.v)])
  const nameLen = c.compare ? capital(c.compare.name).length : 0
  const nameAt = beforeName(nameLen, was, geo, W - Rr - 2)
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
        if (clean) how.current = e.pointerType === 'touch' ? 'touch' : 'mouse'
        if (pick && how.current === 'mouse') hold.move(indexAt(e), { x: e.clientX, y: e.clientY })
        else onAt(indexAt(e))
      }}
      onPointerDown={clean ? (e) => {
        how.current = e.pointerType === 'touch' ? 'touch' : 'mouse'
        setTouch(how.current === 'touch')
        hold.read(indexAt(e))
      } : undefined}
      onPointerLeave={(e) => {
        if (clean && e.pointerType === 'touch') return // a finger lifted: the point stays until the next tap elsewhere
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
          {(clean || !ph) && (
            <text x={0} y={Y(g) + 4} fill="var(--mk-axis)" fontSize="12">
              {write(g)}
            </text>
          )}
        </g>
      ))}
      {bars && <OutcomeBars bars={bars} g={{ X, T, B, L, W, Rr, span, axis: !ph }} />}
      {banded && (
        <>
          <path className="chusual" d={bandPath} fill="var(--mk-text)" fillOpacity=".08" />
          <text className="lbl lbl-halo" data-lbl="5" x={usualAt[0] - 2} y={usualAt[1] - 4} textAnchor="end" fill="var(--mk-axis)" fontSize="11">{copy.usualTag}</text>
        </>
      )}
      {c.compare && before.length > 1 && (
        <>
          <path className="chbefore" d={stretch(was, segments(was), 0, was.length - 1)} fill="none" stroke="var(--mk-muted)" strokeWidth="1.25" strokeDasharray="1 5" strokeLinecap="round" opacity=".75" />
          {nameAt && <text className="lbl lbl-halo" data-lbl="5" style={{ opacity: at !== null && pts[at] && Math.abs(pts[at].i - before[before.length - 1].i) <= 2 ? 0 : undefined }} x={nameAt.x} y={nameAt.y} textAnchor="end" fill="var(--mk-axis)" fontSize="12">{capital(c.compare.name)}</text>}
        </>
      )}
      <DownMarks downs={c.downs} g={{ edge, B, L, W, Rr, LANE, clean: !!clean, ph }} />
      {f0 > 0 && !clean && (
        <>
          <rect x={edge(0)} y={T} width={edge(f0) - edge(0)} height={B - T} fill="var(--mk-nowshade)" />
          {!ph && <text className="lbl" data-lbl="6" x={edge(0) + 6} y={T + 14} fill="var(--mk-axis)" fontSize="12">{copy.beforeFirst}</text>}
        </>
      )}
      {c.live && !clean && <FutureHatch x={nowEdge} y={T} width={Math.max(0, W - Rr - nowEdge)} height={B - T} />}
      {drawn.length > 0 && (
        <g>
          <defs>
            <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--mk-lime)" stopOpacity=".16" />
              <stop offset="1" stopColor="var(--mk-lime)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L${geo[geo.length - 1][0]},${B} L${geo[0][0]},${B} Z`} fill={`url(#${fill})`} />
          <path d={solid} fill="none" stroke={clean ? 'var(--mk-lime)' : 'var(--mk-text)'} strokeOpacity={clean ? 1 : 0.55} strokeWidth="2" strokeLinecap="round" />
          {dashed && <path d={tail} fill="none" stroke="var(--mk-lime)" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" />}
          {pts.map((p, i) => {
            if (!judged(p) || i < f0) return null
            const k = i - f0
            return (
              <path
                key={p.i}
                className="chhot"
                d={stretch(geo, segs, Math.max(0, k - 1), Math.min(geo.length - 1, k + 1))}
                fill="none"
                stroke={judged(p) === 'up' ? 'var(--mk-lime)' : 'var(--mk-red)'}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )
          })}
          {c.live && !clean && (
            <g>
              <circle cx={X(last.i)} cy={Y(last.v)} r="4" fill="none" stroke={DOT[judged(last) || 'none']} strokeWidth="1.5">
                <animate attributeName="r" values="4;12" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="opacity" values=".7;0" dur="1.8s" repeatCount="indefinite" />
              </circle>
              <circle cx={X(last.i)} cy={Y(last.v)} r="4.5" fill={DOT[judged(last) || 'none']} stroke="var(--mk-card)" strokeWidth="2" />
            </g>
          )}
        </g>
      )}
      {run && <RunPill run={run} pill={pill} X={X} B={B} />}
      {faces && <OutcomeFaces faces={faces} id={fill} X={X} Y={(i) => (pts[i] ? Y(pts[i].v) : null)} top={T} gap={ph ? 22 : 28} keep={keepOf(usualAt, nameAt, nameLen)} />}
      {(!clean || clean.notes) && <NoteMarks notes={c.notes} X={X} cy={lane} />}
      {ticks.map((p) => (
        <text key={p.i} x={ph ? Math.max(20, Math.min(W - 20, X(p.i))) : X(p.i)} y={B + lanePx + 17} fill="var(--mk-axis)" fontSize="12" textAnchor="middle">
          {p.tick}
        </text>
      ))}
      {at !== null && pts[at] && (
        <>
          <line x1={X(pts[at].i)} x2={X(pts[at].i)} y1={T} y2={B} stroke="var(--mk-text)" strokeOpacity=".35" />
          {before[at - f0] && <circle cx={X(pts[at].i)} cy={Y(before[at - f0].v)} r="3" fill="var(--mk-card)" stroke="var(--mk-muted)" strokeWidth="1.25" />}
          <circle cx={X(pts[at].i)} cy={Y(pts[at].v)} r="4" fill="var(--mk-text)" />
        </>
      )}
    </svg>
  )
  // The point under the pointer, read out next to it: "13:00 · 42 people · yesterday 31 · +35%".
  const hover = at !== null ? pts[at] : undefined
  const tip = <Tip width={W} under={clean?.card ? H : undefined} at={hover ? { x: X(hover.i), y: Y(hover.v), body: clean?.card && at !== null ? <div ref={cardBox} className="xmo-hold" data-held={hold.held || undefined} onPointerEnter={hold.enter} onPointerLeave={(e) => e.pointerType !== 'touch' && hold.leave()}>{clean.card(at, { touch })}</div> : readOf(hover.name, hover.raw, c.compare?.name ?? null, hover.was, hover.delta) + (bars && bars.kind !== 'views' && bars.vals[hover.i] ? ` · ${bars.read(bars.vals[hover.i])}` : '') } : null} />
  const key = clean ? null : <OutcomeKey c={c} />
  if (!layer) return <>{chart}{tip}{key}</>
  return (
    <div className="chlay">
      {chart}
      {tip}
      {key}
      <div className="chlay-in">{layer({ x: X, y: (v: number) => Y(v) - LAYER_TOP, vals: pts.map((p) => p.v), w: W, top: T - LAYER_TOP, lane: lane - LAYER_TOP })}</div>
    </div>
  )
}
