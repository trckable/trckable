import { describe, expect, it } from 'vitest'
import { brandOf, brandSuggestions } from './brandSuggest'

const row = (key: string, impressions: number, position = 8, ctr = 0.02) => ({ key, clicks: Math.round(impressions * ctr), impressions, ctr, position })

describe('brandSuggestions', () => {
  it('finds queries holding the domain name in any spacing, most searched first, not the name itself', () => {
    const rows = [row('kalendar festash', 40), row('kalendari i festave 2026', 900), row('Kalendar  Festash shqip', 12), row('kalendarfestash app', 30)]
    expect(brandSuggestions(rows, 'www.kalendarfestash.com', '')).toEqual(['kalendarfestash app', 'kalendar festash shqip'])
  })

  it('takes short navigational queries even without the domain name', () => {
    expect(brandSuggestions([row('acme tools', 50, 1.1, 0.6), row('best hammer', 80, 1.2, 0.1)], 'acme.io', '')).toEqual(['acme tools'])
  })

  it('leaves out the name already counted, rare and long queries, and keeps three', () => {
    const rows = [row('acme', 99, 1, 0.9), row('acmeshop', 2), row('acme a b c', 50), row('acme x', 9), row('acme y', 8), row('acme z', 7), row('acme w', 6)]
    expect(brandSuggestions(rows, 'acme.io', '')).toEqual(['acme x', 'acme y', 'acme z'])
    expect(brandSuggestions([row('acme x', 9)], 'acme.io', 'Acme X')).toEqual([])
  })

  it('copes with no rows', () => {
    expect(brandSuggestions(null, 'acme.io', '')).toEqual([])
    expect(brandOf('www.Shop.de')).toBe('shop')
  })
})
