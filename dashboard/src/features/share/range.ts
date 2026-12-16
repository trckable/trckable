// The days a custom period opens on: the card is drawn for days that exist (up to today, from the site's first data),
// and the server reads the same bounds again.
import { addDays, diffDays, type ISODate } from '../../lib/dates'

/** The range the picker opens on: the last 30 days, no earlier than the first day of data. */
export function openRange(today: ISODate, first?: string): { from: ISODate; to: ISODate } {
  const from = addDays(today, -29)
  return { from: first && from < first && diffDays(first, today) >= 0 ? first : from, to: today }
}
