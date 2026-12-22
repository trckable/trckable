// The details window's own words: what it is called, how it is searched and what it says about the page's filters.
import { defineCopy } from '../../i18n'

export const copy = defineCopy('v2details', {
  details: 'Details',
  more: 'More',
  chartTables: 'The chart in tables',
  moreLabel: (card: string) => `More tables of ${card}`,
  detailsLabel: (table: string) => `Open ${table} in full`,
  close: 'Close',
  search: 'Search',
  searchLabel: (table: string) => `Search ${table}`,
  filtered: (what: string) => `Filtered like the page: ${what}`,
  leftAtOnce: 'Left after one page',
  same: '≈',
  people: 'People',
  change: 'Change',
  nothing: 'Nothing found.',
  empty: 'Nothing here in this period.',
  tapRow: 'Tap a row to filter the page by it.',
})
