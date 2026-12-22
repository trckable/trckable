// The four cards of the one page, the tabs each holds, which tab each opens on, and the tab a person last chose for a
// site. Pure but for the browser's storage: onePageCards.test.ts.
import { isShared } from '../../lib/me'
import { offered } from './sections'
import type { Tab } from './types'

export type CardId = 'sources' | 'pages' | 'audience' | 'goals'
/** The tables a card can show: the report's own, Google's searches (keyword) and the funnel. */
export type OneTab = Extract<Tab, 'channel' | 'sources' | 'utm' | 'pages' | 'entries' | 'exits' | 'countries' | 'cities' | 'devices' | 'browsers' | 'goals' | 'funnels' | 'earners'> | 'keyword'

export const CARDS: { id: CardId; tabs: OneTab[]; first: OneTab }[] = [
  { id: 'sources', tabs: ['channel', 'sources', 'utm', 'keyword'], first: 'sources' },
  { id: 'pages', tabs: ['pages', 'entries', 'exits'], first: 'pages' },
  { id: 'audience', tabs: ['countries', 'cities', 'devices', 'browsers'], first: 'countries' },
  { id: 'goals', tabs: ['goals', 'funnels', 'earners'], first: 'goals' },
]

/** The tabs of a card that are offered here: Google's searches are the site's own people's (not a shared link's), the rest follow what the link or the site offers. */
export const tabsOf = (id: CardId): OneTab[] => (CARDS.find((c) => c.id === id)?.tabs ?? []).filter((t) => (t === 'keyword' ? !isShared() : offered(t)))

/** The card and tab an address names (?x=pages, or Google's old Search which opens Keyword); none for what is not a tab of a card. */
export function placeOf(tab: Tab, source?: string): { card: CardId; tab: OneTab } | null {
  if (tab === 'sources' && source === 'google') return { card: 'sources', tab: 'keyword' }
  const card = CARDS.find((c) => (c.tabs as string[]).includes(tab))
  return card ? { card: card.id, tab: tab as OneTab } : null
}

const key = (site: string) => `trckable:explore:tabs:${site}`

export type Chosen = Partial<Record<CardId, OneTab>>

export function recall(site: string): Chosen {
  try {
    const v = JSON.parse(localStorage.getItem(key(site)) ?? '{}') as Chosen
    const ok = (c: (typeof CARDS)[number]) => {
      const t = v[c.id]
      return !!t && c.tabs.includes(t)
    }
    return Object.fromEntries(CARDS.filter(ok).map((c) => [c.id, v[c.id]]))
  } catch {
    return {}
  }
}

export function remember(site: string, chosen: Chosen) {
  try {
    localStorage.setItem(key(site), JSON.stringify(chosen))
  } catch {
    /* private window: the choice lasts until the page is left */
  }
}

/** The tab a card shows: the one chosen if it is offered, else the card's first (or the first that is offered). */
export function shownTab(id: CardId, chosen: Chosen): OneTab | null {
  const tabs = tabsOf(id)
  const want = chosen[id]
  if (want && tabs.includes(want)) return want
  const first = CARDS.find((c) => c.id === id)?.first
  return first && tabs.includes(first) ? first : (tabs[0] ?? null)
}
