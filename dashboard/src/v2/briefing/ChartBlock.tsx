// The chart of the one page with what lives over it: the moments' markers, the sources' pills and the busy band, drawn
// in the chart's own layer.
import { Suspense } from 'react'
import { lazyLoad } from '../../lib/lazyLoad'
import { queryOf } from '../../lib/dashQuery'
import { isShared } from '../../lib/me'
import { readView } from '../../lib/url'
import type { Bucket, Point, Site } from '../../lib/api'
import type { Range } from '../../lib/dates'
import { HeroChart, type ChartIn, type Clean } from '../ui/DayChart'
import type { ChartGeo } from '../../features/moments/marks'

// The moments, the sources' pills and the busy band over the chart: their own chunk, drawn when the chart is.
const MomentLayer = lazyLoad(() => import('../../features/moments/MomentLayer'))
const SurgeBand = lazyLoad(() => import('../../features/signals/SurgeBand').then((m) => ({ default: m.SurgeBand })))

interface ChartBlockProps {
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
  /** The layers ticked, the axis, the dates and the hover card. */
  clean: Clean
}

export function ChartBlock(p: ChartBlockProps) {
  const view = readView(new URLSearchParams(location.search))
  const query = queryOf(view, p.range)
  const labels = p.series.map((x) => x.t)
  // The clean chart carries the notes' layer (which holds the busy moment too) only when notes are ticked; with a moment in the address and no notes, the moment alone.
  const busy = p.clean.moment ? view.surge : undefined
  const layer =
    isShared() || (!p.clean.notes && !busy)
      ? undefined
      : (g: ChartGeo) => (
          <Suspense fallback={null}>
            {!p.clean.notes && busy ? (
              <SurgeBand site={p.site.id} tz={p.site.timezone} started={busy} g={g} labels={labels} filters={query.filters ?? []} taken={[]} />
            ) : (
              <MomentLayer g={g} site={p.site} query={query} labels={labels} series={p.series} bucket={p.bucket} money={p.money ?? (() => '')} record={p.record ?? null} />
            )}
          </Suspense>
        )
  return (
    <div className="chwrap">
      <div className="chplot">
        <HeroChart c={p.chart} at={p.at} onAt={p.onAt} clean={p.clean} layer={layer} />
      </div>
    </div>
  )
}
