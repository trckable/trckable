// The four cards of the one page, the tabs each holds, which tab each opens on, and the tab a person last chose for a
// site. Pure but for the browser's storage: onePageCards.test.ts.
import { isShared } from '../../lib/me'
import { offered } from './sections'
import type { Tab } from './types'

export type CardId = 'sources' | 'pages' | 'audience' | 'goals'
/** The tables a card can show: the report's own, Google's searches (keyword) and the funnel. */
export type OneTab = Extract<Tab, 'channel' | 'sources' | 'utm' | 'pages' | 'entries' | 'exits' | 'countries' | 'cities' | 'devices' | 'browsers' | 'goals' | 'funnels' | 'earners' | 'customers'> | 'keyword'

export const CARDS: { id: CardId; tabs: OneTab[]; first: OneTab }[] = [
  { id: 'sources', tabs: ['channel', 'sources', 'utm', 'keyword'], first: 'sources' },
  { id: 'pages', tabs: ['pages', 'entries', 'exits'], first: 'pages' },
  { id: 'audience', tabs: ['countries', 'cities', 'devices', 'browsers'], first: 'countries' },
  { id: 'goals', tabs: ['goals', 'funnels', 'earners', 'customers'], first: 'goals' },
]

/** The tab that lists who paid: it is there only where payments are connected (`paid`), and never on a shared link (the report a link reads has no customers). */
const PAID_ONLY: OneTab[] = ['customers']

/** The tabs of a card that are offered here: Google's searches are the site's own people's (not a shared link's), Customers where payments are connected, the rest follow what the link or the site offers. */
export const tabsOf = (id: CardId, paid: boolean): OneTab[] =>
  (CARDS.find((c) => c.id === id)?.tabs ?? []).filter((t) => (t === 'keyword' ? !isShared() : offered(t)) && (paid || !PAID_ONLY.includes(t)))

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
export function shownTab(id: CardId, chosen: Chosen, paid: boolean): OneTab | null {
  const tabs = tabsOf(id, paid)
  const want = chosen[id]
  if (want && tabs.includes(want)) return want
  const first = CARDS.find((c) => c.id === id)?.first
  return first && tabs.includes(first) ? first : (tabs[0] ?? null)
}

/** The card tabs the details window shows as one plain list read from the page's own report: no request of its own, so it is also the only window a shared link can open. */
export const PLAIN_TABS: Tab[] = ['channel', 'sources', 'utm', 'pages', 'entries', 'exits', 'countries', 'cities', 'devices', 'browsers', 'earners']

/** The tables a card holds under its More (the card's tabs are the ones it shows). The one map of where every table lives: the plan's table. */
export const MORE: Record<CardId, Tab[]> = {
  sources: ['outbound', 'ai', 'answers', 'mentions'],
  pages: ['reading', 'paths', 'groups', 'speed'],
  audience: ['regions', 'languages', 'timezones', 'networks', 'bversion', 'screens', 'people'],
  goals: ['sales', 'payments', 'retention', 'vsale', 'toconvert', 'flow', 'sells', 'revmap'],
}

/** The chart's own More, in the page's ⋯ menu. */
export const CHART_MORE: Tab[] = ['overtime', 'hours', 'highlights']

/** A card's More tables that are offered here (Networks only when a visit named a provider, Mentions and Answers when the site has them). */
export const moreOf = (id: CardId): Tab[] => MORE[id].filter(offered)

export const chartMore = (): Tab[] => CHART_MORE.filter(offered)

/** Where an address lands: on the page itself (the chart, or the Briefing's own content), on a tab of a card, or in the details window (a table under More). */
export type Landing = 'page' | 'card' | 'window'

export function landing(tab: Tab, source?: string): Landing {
  if (tab === 'overview' || tab === 'changed') return 'page'
  return placeOf(tab, source) ? 'card' : 'window'
}
