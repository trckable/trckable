// The constants and small helpers the day chart shares with the pages that read its points.
import type { ReactNode } from 'react'
import { tag } from '../../i18n'
import { dateFmt } from '../../lib/format'
import type { Pt } from './smooth'

/** The boxes the line's own labels take (its usual, the period before's name): a face keeps clear of them. */
export const keepOf = (usual: Pt | undefined, name: { x: number; y: number } | null | undefined, chars: number) => [
  ...(usual ? [{ l: usual[0] - 44, r: usual[0], t: usual[1] - 18, b: usual[1] }] : []),
  ...(name ? [{ l: name.x - chars * 7, r: name.x, t: name.y - 14, b: name.y + 2 }] : []),
]

/** The layer starts this far down the chart, under the line of words that sits on its top edge. */
export const LAYER_TOP = 26
/** The lane under the plot, above the axis, that the notes, sales, outages and moments share. */
export const LANE = 26

export const DOT = { up: 'var(--mk-lime)', dn: 'var(--mk-red)', none: 'var(--mk-text)' }

/** `layer` draws over the plot, in pixels of the chart's own box: the moments' markers, the sources' pills, the busy band. */
/** The clean chart (the Explore page's): one line, a grid, dates along the bottom, and only the layers a person ticked. */
export interface Clean {
  revenue: boolean
  payments: boolean
  usual: boolean
  notes: boolean
  /** A busy moment is named by the address: the lane its marker stands on is kept, though the notes are off. */
  moment?: boolean
  /** The date of each bucket ("2026-09-17T09:00"), for the axis. */
  dates: string[]
  /** The people of each bucket, whatever number the line shows: the site had begun once somebody came. */
  people?: number[]
  /** How the axis writes a value, where the line is not a count (money comes in cents, a share in hundredths). */
  axis?: (n: number) => string
  /** What the hover says of a bucket (the page writes the card; it is only read from what is loaded). */
  card?: (i: number, how: { touch: boolean }) => ReactNode
  /** Picking a bucket: whether it can be opened, and opening it. A mouse clicks, a finger taps then presses the card's button, a key presses Enter. */
  pick?: { can: (i: number) => boolean; open: (i: number) => void }
}

/** "17 Sep": the day first, as the page says its dates. */
export function dayMonth(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T12:00:00Z`)
  const parts = dateFmt(tag ?? 'en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' }).formatToParts(d)
  return `${parts.find((x) => x.type === 'day')?.value ?? ''} ${parts.find((x) => x.type === 'month')?.value ?? ''}`.trim()
}
