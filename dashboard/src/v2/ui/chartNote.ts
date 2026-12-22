// The words under the chart's down stretches. Pure: chart.test.ts.
import { copy } from '../briefing/copy'
import { duration } from '../../features/incidents/model'
import type { ChartIn } from './DayChart'

const span = (min: number) => duration(min * 60)

/** The word under the red of the chart's down stretches: one stretch says its own minutes, several say one line for all of them, so no two labels meet. */
export function downLabel(downs: ChartIn['downs'], short: boolean): string {
  if (downs.length === 1) return short ? copy.downShort(span(downs[0].min), downs[0].now) : copy.downLabel(span(downs[0].min), downs[0].now)
  return copy.downMany(downs.length, span(downs.reduce((n, d) => n + d.min, 0)))
}
