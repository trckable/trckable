// Opening and closing the details window. It is the address's: x names the table and a card's own table also says xw=1
// (a table under More opens it without), so a link opens it, Back closes it, and a table is never two things at once.
import type { Filter } from '../../lib/api'
import { setView, type ViewState } from '../../lib/url'
import { isShared } from '../../lib/me'
import { landing, PLAIN_TABS } from './onePageCards'
import type { OneTab } from './onePageCards'
import { offered } from './sections'
import type { Ask } from './open'
import type { Tab } from './types'

/** The address of a card's own table's details (Keyword's are Google's whole search table). */
export function detailsAddress(tab: Tab | OneTab): Partial<ViewState> {
  if (tab === 'keyword') return { xp: 'sources', xs: 'google', xg: undefined, xw: true }
  const own = landing(tab) === 'card'
  return { xp: tab, xs: undefined, xg: undefined, xw: own ? true : undefined }
}

/** The table the window shows for an address, or null while it is shut. */
export function windowTab(ask: Ask, xw: boolean | undefined): Tab | null {
  const tab = wanted(ask, xw)
  if (!tab || !isShared()) return tab
  // A shared link opens only what it offers and what the report it already has can fill: Google's table, Sales and the rest ask endpoints a link has no part in.
  return PLAIN_TABS.includes(tab) && offered(tab) ? tab : null
}

function wanted(ask: Ask, xw: boolean | undefined): Tab | null {
  const where = landing(ask.tab, ask.source)
  if (where === 'window') return ask.tab
  // A goal named in the address opens on its own page there, in links from before the window too.
  if (where === 'card' && (xw || ask.goal)) return ask.tab === 'sources' && ask.source === 'google' ? 'search' : ask.tab
  return null
}

/** The address of the page behind the window: the table it stood on if it is a card's, else the page. */
export function pageAddress(tab: Tab): Partial<ViewState> {
  if (tab === 'search') return { xp: 'sources', xs: 'google', xg: undefined, xw: undefined }
  return { xp: landing(tab) === 'card' ? tab : 'overview', xs: undefined, xg: undefined, xw: undefined }
}

// The address the window was opened at, while it is the one we pushed: closing then goes Back, so Back and ✕ are the same step.
let pushed: string | null = null
if (typeof window !== 'undefined') window.addEventListener('popstate', () => (pushed = null))

export function openDetails(tab: Tab | OneTab) {
  setView(detailsAddress(tab))
  pushed = location.href
}

export function closeDetails(tab: Tab) {
  if (pushed === location.href) {
    pushed = null
    history.back()
  } else setView(pageAddress(tab), { replace: true })
}

/** A tap on a row in the window: the filter is set, the window closes and the page shows the chip. */
export function narrowFrom(tab: Tab, filters: Filter[]) {
  pushed = null
  setView({ ...pageAddress(tab), xf: filters })
}
