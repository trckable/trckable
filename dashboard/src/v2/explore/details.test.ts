import { afterEach, describe, expect, it } from 'vitest'
import { setShared, setSharedScope } from '../../lib/me'
import { readView, writeView } from '../../lib/url'
import { detailsAddress, pageAddress, windowTab } from './detailsOpen'
import { CARDS, CHART_MORE, landing, MORE } from './onePageCards'
import { ALL_TABS, offered } from './sections'
import type { Tab } from './types'

describe('where every table lives', () => {
  it('is reachable exactly once: a card tab, a More, the chart More, or the page itself', () => {
    const homes = [...CARDS.flatMap((c) => c.tabs as string[]), ...Object.values(MORE).flat(), ...CHART_MORE, 'overview', 'changed']
    for (const t of ALL_TABS) expect(homes.filter((h) => h === t), t).toHaveLength(1)
  })

  it('holds no table the sections do not know', () => {
    const known = new Set<string>([...ALL_TABS, 'channel', 'keyword'])
    for (const t of [...Object.values(MORE).flat(), ...CHART_MORE]) expect(known.has(t), t).toBe(true)
  })
})

describe('an address lands on the right thing', () => {
  it.each([
    ['overview', 'page'],
    ['changed', 'page'],
    ['pages', 'card'],
    ['funnels', 'card'],
    ['earners', 'card'],
    ['customers', 'card'],
    ['payments', 'window'],
    ['speed', 'window'],
    ['ai', 'window'],
    ['answers', 'window'],
    ['hours', 'window'],
    ['regions', 'window'],
  ] as const)('%s is the %s', (tab, where) => {
    expect(landing(tab as Tab)).toBe(where)
  })

  it("Google's old Search is the Keyword tab", () => {
    expect(landing('sources', 'google')).toBe('card')
  })

  it('every table of every card lands on its card or in the window, never on the page', () => {
    for (const t of [...Object.values(MORE).flat(), ...CHART_MORE]) expect(landing(t)).toBe('window')
    for (const c of CARDS) for (const t of c.tabs) if (t !== 'keyword') expect(landing(t as Tab)).toBe('card')
  })
})

describe('the window', () => {
  it('is the owner\'s whatever the table', () => {
    expect(windowTab({ tab: 'networks', filters: [] }, undefined)).toBe('networks')
    expect(windowTab({ tab: 'sources', filters: [], source: 'google' }, true)).toBe('search')
  })

  it("opens on a goal's own page for an address that names one, and shutting it drops the goal", () => {
    expect(windowTab({ tab: 'goals', filters: [], goal: 'signup' }, undefined)).toBe('goals')
    expect(windowTab({ tab: 'goals', filters: [] }, undefined)).toBeNull()
    expect(pageAddress('goals')).toMatchObject({ xp: 'goals', xg: undefined, xw: undefined })
  })

  it('opens the customers list from the Details of its tab, and the tab alone shuts it', () => {
    expect(detailsAddress('customers')).toMatchObject({ xp: 'customers', xw: true })
    expect(windowTab({ tab: 'customers', filters: [] }, true)).toBe('customers')
    expect(windowTab({ tab: 'customers', filters: [] }, undefined)).toBeNull()
    expect(pageAddress('customers')).toMatchObject({ xp: 'customers', xw: undefined })
  })

  it('opens for a table under More from the address alone', () => {
    expect(windowTab({ tab: 'payments', filters: [] }, undefined)).toBe('payments')
  })

  it('opens on a card table only with xw, and stays shut for the page', () => {
    expect(windowTab({ tab: 'pages', filters: [] }, undefined)).toBeNull()
    expect(windowTab({ tab: 'pages', filters: [] }, true)).toBe('pages')
    expect(windowTab({ tab: 'overview', filters: [] }, true)).toBeNull()
    expect(windowTab({ tab: 'changed', filters: [] }, true)).toBeNull()
  })

  it("shows Google's whole table for Keyword", () => {
    expect(detailsAddress('keyword')).toMatchObject({ xp: 'sources', xs: 'google', xw: true })
    expect(windowTab({ tab: 'sources', filters: [], source: 'google' }, true)).toBe('search')
  })

  it('writes and reads its address', () => {
    const v = readView(new URLSearchParams('x=pages&xw=1'))
    expect(v.xw).toBe(true)
    expect(writeView(v)).toContain('xw=1')
    expect(readView(new URLSearchParams('x=pages')).xw).toBeUndefined()
    expect(readView(new URLSearchParams('x=pages&xw=0')).xw).toBeUndefined()
  })

  it('goes back to the card it came from, or to the page', () => {
    expect(pageAddress('pages')).toMatchObject({ xp: 'pages', xw: undefined })
    expect(pageAddress('search')).toMatchObject({ xp: 'sources', xs: 'google' })
    expect(pageAddress('payments')).toMatchObject({ xp: 'overview', xw: undefined })
  })
})

describe('a shared link', () => {
  afterEach(() => setSharedScope())

  const every = [...ALL_TABS, 'channel', 'search'] as Tab[]

  it('opens no window of a table it does not offer, whatever the address says', () => {
    setShared()
    setSharedScope([])
    for (const t of every) {
      for (const xw of [undefined, true]) {
        const w = windowTab({ tab: t, filters: [] }, xw)
        if (w) expect(offered(w), `${t} ${xw}`).toBe(true)
      }
    }
    for (const t of ['countries', 'networks', 'sales', 'payments', 'customers', 'regions', 'speed', 'reading'] as Tab[]) expect(windowTab({ tab: t, filters: [] }, true), t).toBeNull()
    expect(windowTab({ tab: 'sources', filters: [], source: 'google' }, true)).toBeNull()
  })

  it('opens only a list of the report it already has, and only where the link offers the table', () => {
    setShared()
    setSharedScope(['pages'])
    const open = every.filter((t) => windowTab({ tab: t, filters: [] }, true) !== null)
    expect(open).toEqual(['pages'])
  })
})
