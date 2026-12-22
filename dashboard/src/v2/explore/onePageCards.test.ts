import { beforeEach, describe, expect, it, vi } from 'vitest'
import { placeOf, recall, remember, shownTab, tabsOf } from './onePageCards'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) })
})

describe('the cards', () => {
  it('open Sources on Referrer and the others on their first tab', () => {
    expect(shownTab('sources', {}, true)).toBe('sources')
    expect(shownTab('pages', {}, true)).toBe('pages')
    expect(shownTab('audience', {}, true)).toBe('countries')
    expect(shownTab('goals', {}, true)).toBe('goals')
  })
  it('hold the tabs of the plan', () => {
    expect(tabsOf('sources', true)).toEqual(['channel', 'sources', 'utm', 'keyword'])
    expect(tabsOf('pages', true)).toEqual(['pages', 'entries', 'exits'])
    expect(tabsOf('audience', true)).toEqual(['countries', 'cities', 'devices', 'browsers'])
    expect(tabsOf('goals', true)).toEqual(['goals', 'funnels', 'earners', 'customers'])
  })
  it('leave Customers out where no payments are connected', () => {
    expect(tabsOf('goals', false)).toEqual(['goals', 'funnels', 'earners'])
    expect(shownTab('goals', { goals: 'customers' }, false)).toBe('goals')
  })
  it('remember the chosen tab for each site', () => {
    remember('a', { pages: 'exits' })
    expect(recall('a')).toEqual({ pages: 'exits' })
    expect(recall('b')).toEqual({})
    expect(shownTab('pages', recall('a'), true)).toBe('exits')
  })
  it('forget a tab that is not the card’s', () => {
    store.set('trckable:explore:tabs:a', JSON.stringify({ pages: 'countries' }))
    expect(recall('a')).toEqual({})
  })
})

describe('an address', () => {
  it('names a card’s tab', () => {
    expect(placeOf('exits')).toEqual({ card: 'pages', tab: 'exits' })
    expect(placeOf('channel')).toEqual({ card: 'sources', tab: 'channel' })
    expect(placeOf('earners')).toEqual({ card: 'goals', tab: 'earners' })
    expect(placeOf('customers')).toEqual({ card: 'goals', tab: 'customers' })
  })
  it('opens Keyword for Google’s old Search', () => {
    expect(placeOf('sources', 'google')).toEqual({ card: 'sources', tab: 'keyword' })
  })
  it('names nothing for a table that is not on a card', () => {
    expect(placeOf('payments')).toBeNull()
    expect(placeOf('overview')).toBeNull()
  })
})
