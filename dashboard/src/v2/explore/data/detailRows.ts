// The rows of a card's tab in full, for the details window: every row (not five), each with the change against the period
// before and, where the table has one, up to two quiet columns. Pure: detailRows.test.ts.
import type { Report } from '../../../lib/api'
import { fmtInt, fmtPct } from '../../../lib/format'
import { copy } from '../copy'
import { copy as words } from '../detailsCopy'
import type { How, Row, Tab, Tone } from '../types'
import { changeOf } from './stats'
import { reportRows, type OneRow } from './onePage'
import { howParts } from './mapReport'

interface DetailRow extends OneRow {
  /** The change against the period before ("+12%"), empty where there is nothing to say. */
  change: { tag: string; tone: Tone }
  /** The extra columns, in order. */
  cols: string[]
}

/** The extra columns a table can show beside its people, and what each is called. */
export function columnsOf(tab: Tab): string[] {
  if (tab === 'sources' || tab === 'utm' || tab === 'channel') return [copy.signedUp]
  if (tab === 'entries' || tab === 'exits') return [words.leftAtOnce]
  return []
}

function colsOf(tab: Tab, row: Row): string[] {
  if (columnsOf(tab).length === 0) return []
  if (tab === 'entries' || tab === 'exits') return [row.br === undefined ? '–' : fmtPct(row.br)]
  return [row.su === undefined ? '–' : fmtInt(row.su)]
}

export function detailRows(tab: Tab, report: Report, money: (minor: number) => string): DetailRow[] {
  return reportRows(tab, report, money, 100_000).map((r) => {
    const row = r.row
    const change = row && row.c > 0 ? changeOf(row.v, row.c, words.same) : { tag: '', tone: '' as Tone }
    return { ...r, change, cols: row ? colsOf(tab, row) : [] }
  })
}

/** The ways people opened the site, above the Devices list, once an app brought anyone: read from the page's own report, no request of its own. */
export function howOf(tab: Tab, r: Report): How[] {
  return tab === 'devices' ? howParts(r.current.dims.device_app) : []
}

/** The countries the map above the Countries and Cities lists shades, from the page's own report: none where nobody was placed. */
export function mapRowsOf(tab: Tab, r: Report): Row[] {
  if (tab !== 'countries' && tab !== 'cities') return []
  return reportRows('countries', r, () => '', 100_000).flatMap((o) => (o.row?.code && o.row.v > 0 ? [o.row] : []))
}
