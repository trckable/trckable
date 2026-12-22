// The fixture answers `hour` the way the server does: one hour of one day, whose people are the hourly chart's point.
import { describe, expect, it } from 'vitest'
import { END, SITES } from './data'
import { buildWorld } from './engine'
import { dateOf, reportOf, type Ctx } from './report'

const w = buildWorld('hn')
const c: Ctx = { w, nowAbs: END * 1440 + w.sc.now, conn: { rev: true, search: false, goals: true, uptime: true, alerts: true } }
const site = w.sc.site || SITES[0].id
const day = dateOf(c, END - 1)

describe('the fixture report of one hour', () => {
  it('has the people of that hour of the hourly series, for every hour of a day', () => {
    const series = reportOf(c, site, { from: day, to: day, bucket: 'hour', filters: [] }).current.series
    expect(series).toHaveLength(24)
    series.forEach((p, h) => {
      const r = reportOf(c, site, { from: day, to: day, hour: h, filters: [] })
      expect(r.current.kpis.visitors, `hour ${h}`).toBe(p.visitors)
      expect(r.current.series).toHaveLength(1)
    })
  })
  it('keeps the people of a day, and the breakdowns of an hour add up to its people', () => {
    const one = reportOf(c, site, { from: day, to: day, filters: [] })
    const points = reportOf(c, site, { from: day, to: day, bucket: 'hour', filters: [] }).current.series
    expect(one.current.kpis.visitors).toBe(points.reduce((n, p) => n + p.visitors, 0))
    const h = reportOf(c, site, { from: day, to: day, hour: 14, filters: [] })
    expect((h.current.dims.country ?? []).reduce((n, r) => n + r.visitors, 0)).toBe(h.current.kpis.visitors)
  })
  it('puts every person in a city, and a city filter leaves only its people and its sales', () => {
    const all = reportOf(c, site, { from: day, to: day, filters: [] }).current
    const cities = all.dims.city ?? []
    expect(cities.reduce((n, r) => n + r.visitors, 0)).toBe(all.kpis.visitors)
    const one = reportOf(c, site, { from: day, to: day, filters: [{ dim: 'city', not: false, value: cities[0].value }] }).current
    expect(one.kpis.visitors).toBe(cities[0].visitors)
    expect(one.dims.country).toHaveLength(1)
  })
  it('compares an hour with the same hour of the day before', () => {
    const r = reportOf(c, site, { from: day, to: day, hour: 14, compare: 'previous', filters: [] })
    const before = reportOf(c, site, { from: dateOf(c, END - 2), to: dateOf(c, END - 2), hour: 14, filters: [] })
    expect(r.previous?.kpis.visitors).toBe(before.current.kpis.visitors)
  })
})
