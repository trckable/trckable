import { describe, expect, it } from 'vitest'
import type { Report, Result } from '../../../lib/api'
import { columnsOf, detailRows, howOf, mapRowsOf } from './detailRows'

const kpis = { visitors: 1000, sessions: 1200, pageviews: 3000, bounce_rate: 0.4, avg_session_s: 60, views_per_session: 2.5, new_visitor_share: 0.5 }
const rows = (n: number, visitors = 100) => Array.from({ length: n }, (_, i) => ({ value: `/p${i}`, visitors: visitors - i, sessions: visitors - i }))
const result = (pages: ReturnType<typeof rows>): Result => ({ kpis, series: [], dims: { page: pages } }) as unknown as Result
const money = (m: number) => `$${m / 100}`

describe('detailRows', () => {
  it('lists every row, not the card five', () => {
    const r = { current: result(rows(40)) } as Report
    expect(detailRows('pages', r, money)).toHaveLength(40)
  })

  it('says the change against the period before, and nothing without one', () => {
    const r = { current: result(rows(3, 150)), previous: result(rows(3, 100)) } as Report
    expect(detailRows('pages', r, money)[0].change.tag).toBe('+50%')
    expect(detailRows('pages', { current: result(rows(3)) } as Report, money)[0].change.tag).toBe('')
  })

  it('keeps the tap that filters the page', () => {
    const r = { current: result(rows(2)) } as Report
    expect(detailRows('pages', r, money)[0].pick).toEqual({ dim: 'page', value: '/p0' })
  })

  it('has at most two extra columns, none for the plain tables', () => {
    for (const t of ['pages', 'countries', 'devices', 'browsers', 'cities'] as const) expect(columnsOf(t)).toEqual([])
    for (const t of ['sources', 'utm', 'entries', 'exits'] as const) expect(columnsOf(t).length).toBeLessThanOrEqual(2)
  })
})

describe('howOf', () => {
  const app = (value: string, visitors: number) => ({ value, visitors, sessions: visitors })
  const report = (apps: ReturnType<typeof app>[]) => ({ current: { ...result([]), dims: { device_app: apps } } }) as unknown as Report

  it('lists the ways, busiest first, only for Devices and once an app brought someone', () => {
    const r = report([app('Desktop', 50), app('iOS|app', 80), app('iOS|browser', 10)])
    expect(howOf('devices', r).map((p) => p.key)).toEqual(['iOS|app', 'Desktop', 'iOS|browser'])
    expect(howOf('browsers', r)).toEqual([])
  })

  it('says nothing when only browsers and desktops came', () => {
    expect(howOf('devices', report([app('Desktop', 50), app('iOS|browser', 10)]))).toEqual([])
    expect(howOf('devices', { current: result([]) } as Report)).toEqual([])
  })
})

describe('mapRowsOf', () => {
  const at = (value: string, visitors: number) => ({ value, visitors, sessions: visitors })
  const report = (country: ReturnType<typeof at>[]) => ({ current: { ...result([]), dims: { country, city: [at('Berlin', 9)] } } }) as unknown as Report

  it('shades the countries above Countries and above Cities, and above no other list', () => {
    const r = report([at('DE', 40), at('US', 90)])
    for (const t of ['countries', 'cities'] as const) expect(mapRowsOf(t, r).map((c) => [c.code, c.v]).sort()).toEqual([['DE', 40], ['US', 90]])
    for (const t of ['devices', 'pages', 'sources'] as const) expect(mapRowsOf(t, r)).toEqual([])
  })

  it('draws no map when nobody was placed', () => {
    expect(mapRowsOf('countries', report([]))).toEqual([])
    expect(mapRowsOf('countries', { current: result([]) } as Report)).toEqual([])
  })
})
