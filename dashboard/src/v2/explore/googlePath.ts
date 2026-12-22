// Google's side of a period. Google's numbers run 2 to 3 days behind, so they are read for the last complete days that
// cover as many days as the page's period.
import { addDays, diffDays } from '../../lib/dates'

/** How far Google's newest complete day trails today. */
const LAG_DAYS = 3

const GOOGLE = /^(www\.)?google\.[a-z.]+$/

/** A source row that is Google, in any of its country sites. */
export const isGoogle = (value: string): boolean => GOOGLE.test(value)

/** The days Google's two numbers are read for: as long as the period, ending where the period ends or at Google's newest complete day. */
export function seenWindow(range: { from: string; to: string }, today: string): { from: string; to: string } {
  const to = range.to < addDays(today, -LAG_DAYS) ? range.to : addDays(today, -LAG_DAYS)
  return { from: addDays(to, -diffDays(range.from, range.to)), to }
}
