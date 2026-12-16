// When Wrapped is offered: in December the year that is ending, in January the one that just ended. One rule, one
// place; the entry and the tests ask here.

/** The year to look back on at `now`, or null outside December and January. */
export function wrappedYear(now: Date = new Date()): number | null {
  const month = now.getMonth()
  if (month === 11) return now.getFullYear()
  return month === 0 ? now.getFullYear() - 1 : null
}

const key = (site: string, year: number) => `tkb_wrapped_${year}_${site}`

/** Whether this person put the entry away for the site and year. */
export function dismissed(site: string, year: number): boolean {
  try {
    return localStorage.getItem(key(site, year)) === '1'
  } catch {
    return false
  }
}

export function dismiss(site: string, year: number) {
  try {
    localStorage.setItem(key(site, year), '1')
  } catch {
    // a private window: it shows again next time
  }
}
