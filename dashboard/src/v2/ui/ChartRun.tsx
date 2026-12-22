// The two marks the day chart draws along the line: the red bars where the site was down, and the pill that says where
// the run outside the usual began.
import { downLabel } from './chartNote'
import type { Down } from './dayChartTypes'

export function DownMarks({ downs, g }: { downs: Down[]; g: { edge: (i: number) => number; B: number; L: number; W: number; Rr: number; LANE: number; clean: boolean; ph: boolean } }) {
  const { edge, B, L, W, Rr, LANE, clean, ph } = g
  return (
    <>
      {downs.map((d, k) => {
        const mark = clean ? B + 1 : B + 2
        const x1 = edge(d.a)
        const w = Math.max(3, edge(d.b) - x1)
        return (
          <g key={d.a} data-rv={x1}>
            <rect x={x1} y={mark} width={w} height="4" rx="2" fill="var(--mk-red)" />
            {!clean && k === downs.length - 1 && (
              <text x={Math.max(L, Math.min(x1 + w / 2, W - Rr - 40))} y={B + LANE - 3} textAnchor="middle" fill="var(--mk-red)" fontSize="11" fontWeight="600">
                {downLabel(downs, ph)}
              </text>
            )}
          </g>
        )
      })}
    </>
  )
}

export function RunPill({ run, pill, X, B }: { run: { p: { i: number }; text: string; dir: 'up' | 'dn' }; pill: { x: number; y: number; w: number; h: number }; X: (i: number) => number; B: number }) {
  const col = run.dir === 'up' ? 'var(--mk-lime)' : 'var(--mk-red)'
  return (
    <g data-rv={X(run.p.i)} data-run="">
      <line x1={X(run.p.i)} x2={X(run.p.i)} y1={pill.y + pill.h} y2={B} stroke={col} strokeOpacity=".7" strokeDasharray="1.5 3.5" strokeLinecap="round" />
      <rect x={pill.x} y={pill.y} width={pill.w} height={pill.h} rx={pill.h / 2} fill={run.dir === 'up' ? 'var(--mk-limeP)' : 'var(--mk-redP)'} stroke={col} strokeOpacity=".6" />
      <text x={pill.x + pill.w / 2} y={pill.y + pill.h / 2 + 4} textAnchor="middle" fill={col} fontSize="11.5" fontWeight="600">
        {run.text}
      </text>
    </g>
  )
}
