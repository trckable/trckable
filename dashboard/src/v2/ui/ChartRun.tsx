// The red bars the day chart draws under the line where the site was down.
import type { Down } from './dayChartTypes'

export function DownMarks({ downs, edge, B }: { downs: Down[]; edge: (i: number) => number; B: number }) {
  return (
    <>
      {downs.map((d) => {
        const x1 = edge(d.a)
        const w = Math.max(3, edge(d.b) - x1)
        return (
          <g key={d.a} data-rv={x1}>
            <rect x={x1} y={B + 1} width={w} height="4" rx="2" fill="var(--mk-red)" />
          </g>
        )
      })}
    </>
  )
}
