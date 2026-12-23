// What the day chart is given: its points, the usual band, the outages and the marks of the lane.
import type { Bucket } from '../../lib/api'
import type { Compare } from '../briefing/compare'
import type { Face, Outcome } from './outcome'

export interface ChartPoint {
  /** Where on the axis (in buckets from its start). */
  i: number
  /** The bucket's name for the readout: "15:00", "Fri 9 Oct". */
  name: string
  v: number
  /** What was counted so far in a bucket that is still going (`v` is the pace it is on). */
  raw: number
  /** The same bucket of the period before; none without a comparison. */
  was: number | null
  /** How far the bucket stands from it, in percent; none while the bucket is still going or nobody was there before. */
  delta: number | null
}

export interface Down {
  /** From and to, in buckets from the axis start. */
  a: number
  b: number
  min: number
  now: boolean
}

export interface ChartIn {
  points: ChartPoint[]
  /** How many buckets the axis spans, and how many the whole period has (a phone draws all of them). */
  span: number
  full: number
  /** Whether the last point is "now": the line ends dashed there. */
  live: boolean
  /** Whether the site's own history is enough to draw a usual band. */
  band: boolean
  /** The usual range of each bucket of the period, the hours still to come too; none where the site has no usual for it yet. */
  usual: ({ lo: number; hi: number } | null)[]
  /** The period before, as the hover card tells it; none when it has too little before it. */
  compare: Compare | null
  bucket: Bucket
  downs: Down[]
  notes: { i: number; text: string }[]
  /** The site's main outcome per bucket, as bars on an axis of their own: money, sign-ups or pageviews. */
  bars?: { kind: Outcome; vals: number[]; axis: (n: number) => string }
  /** A face on the line at each payment or sign-up, grouped per bucket. */
  faces?: Face[]
}
