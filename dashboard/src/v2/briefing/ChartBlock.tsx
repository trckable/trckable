// The chart of the hero with what lives over and under it: the line of words and the Notes button on top, the moments'
// markers, the sources' pills and the busy band over the plot.
import { Suspense, useRef } from 'react'
import { lazyLoad } from '../../lib/lazyLoad'
import { queryOf } from '../../lib/dashQuery'
import { isShared } from '../../lib/me'
import { readView } from '../../lib/url'
import type { Bucket, Point, Site } from '../../lib/api'
import type { Range } from '../../lib/dates'
import { copy } from './copy'
import { HeroChart, type ChartIn, type Clean } from '../ui/DayChart'
import { UsualRange } from '../ui/UsualRange'
import { capital } from './compare'
import './compareLine.css'
import './briefHead.css'

// The moments, the sources' pills and the busy band over the chart: their own chunk, drawn when the chart is.
const MentionsChip = lazyLoad(() => import('../../features/mentions/MentionsChip'))
const MomentLayer = lazyLoad(() => import('../../features/moments/MomentLayer'))

const TONE = { up: { color: 'var(--mk-green)' }, dn: { color: 'var(--mk-red)' }, none: undefined }

export interface ChartBlockProps {
  site: Site
  range: Range
  chart: ChartIn
  at: number | null
  onAt: (i: number | null) => void
  series: readonly Point[]
  bucket: Bucket
  money?: (minor: number) => string
  /** The busiest day of the last 90, when the chart shows it: a star on the chips' lane. */
  record?: { day: string; people: number } | null
  /** The line over the chart; absent where the page already says it in its own words (the Briefing's sentence). */
  note?: string
  /** Green or red when the line over the chart says how the period stands against the one before. */
  tone?: 'up' | 'dn'
  down: boolean
  notes?: number
  onNotes?: () => void
  /** The clean chart: no line of words, no buttons or legend over it, only the layers ticked. */
  clean?: Clean
}

export function ChartBlock(p: ChartBlockProps) {
  const query = queryOf(readView(new URLSearchParams(location.search)), p.range)
  const labels = p.series.map((x) => x.t)
  const block = useRef<HTMLDivElement>(null)
  const hero = (
    <HeroChart
      c={p.chart}
      at={p.at}
      onAt={p.onAt}
      clean={p.clean}
      layer={
        isShared() || (p.clean && !p.clean.notes)
          ? undefined
          : (g) => (
              <Suspense fallback={null}>
                <MomentLayer g={g} site={p.site} query={query} labels={labels} series={p.series} bucket={p.bucket} money={p.money ?? (() => '')} record={p.record ?? null} />
              </Suspense>
            )
      }
    />
  )
  return (
    <>
      <div className="chwrap" ref={block}>
        {!p.clean && <div className="ch-top">
          {p.note !== undefined && (
            <span className="mk-quiet" id="chNote" data-tone={p.down ? 'dn' : p.tone} style={TONE[p.down ? 'dn' : (p.tone ?? 'none')]}>
              {p.note}
            </span>
          )}
          <span className="mk-quiet" id="chCall" />
          <Suspense fallback={null}>
            <MentionsChip site={p.site} labels={labels} from={p.series[0]?.t.slice(0, 10) ?? p.range.from} to={p.range.to} />
          </Suspense>
          <UsualRange c={p.chart} />
          {p.onNotes && (
            <button type="button" className="gh nbtn" data-info="notes" onClick={p.onNotes}>
              {copy.noteBtn(p.notes ?? 0)}
            </button>
          )}
        </div>}
        <div className="chplot">
          {!p.clean && p.chart.compare && !p.chart.band && (
            <span className="chkey" aria-hidden="true">
              <span data-line="now">{copy.legendNow}</span>
              <span data-line="before">{capital(p.chart.compare.name)}</span>
            </span>
          )}
          {hero}
        </div>
      </div>
    </>
  )
}
