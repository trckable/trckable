import { describe, expect, it } from 'vitest'
import type { Point, Result } from '../../lib/api'
import { chartOf, siteNow } from './chart'

const pts = (xs: number[]): Point[] => xs.map((visitors, h) => ({ t: `2026-10-16T${String(h).padStart(2, '0')}:00`, visitors, pageviews: visitors }))
const res = (xs: number[]): Result => ({ approximate: false, kpis: { visitors: 0, sessions: 0, pageviews: 0, bounce_rate: 0, avg_session_s: 0, views_per_session: 0, new_visitor_share: 0 }, series: pts(xs), dims: {}, goals: null })

describe('the chart of a day', () => {
  const day = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]
  it('stops at the hour it is and shades the hours still to come, with the axis running to the end of the day', () => {
    const c = chartOf({ cur: res(day), prev: res(day), bucket: 'hour', nowT: '2026-10-16T09:30' })
    expect(c.live).toBe(true)
    expect(c.points).toHaveLength(10)
    expect(c.span).toBe(24)
    expect(c.points[0].name).toBe('00:00')
  })
  it('a site whose clock is just past midnight still draws the whole day, not the first few hours', () => {
    const c = chartOf({ cur: res(day), prev: res(day), bucket: 'hour', nowT: '2026-10-16T00:12' })
    expect(c.span).toBe(24)
    expect(c.points).toHaveLength(1)
  })
  it('draws the whole day before while the line stops at now, and tells the change only over the hours that are over', () => {
    const c = chartOf({ cur: res(day.map(() => 2)), prev: res(day), bucket: 'hour', against: 'yesterday', nowT: '2026-10-16T09:30' })
    expect(c.points).toHaveLength(10)
    expect(c.compare?.vals).toEqual(day)
    // Nine hours are over: 18 people against 1 + 2 + ... + 9 = 45.
    expect(c.compare?.pct).toBe(-60)
    expect(c.points[4].was).toBe(5)
  })
  it('a whole past day has every hour and nothing to come', () => {
    const c = chartOf({ cur: res(day), prev: res(day), bucket: 'hour', nowT: '2026-10-17T09:30' })
    expect(c.live).toBe(false)
    expect(c.points).toHaveLength(24)
  })
  it('lifts the hour that is part-way to its full-hour pace, but leaves a barely started one', () => {
    expect(chartOf({ cur: res([0, 10]), prev: res([0, 0]), bucket: 'hour', nowT: '2026-10-16T01:30' }).points[1].v).toBe(20)
    expect(chartOf({ cur: res([0, 10]), prev: res([0, 0]), bucket: 'hour', nowT: '2026-10-16T01:05' }).points[1].v).toBe(10)
  })
  it('has no band without enough of the period before', () => {
    expect(chartOf({ cur: res([1, 2, 3, 4]), prev: res([1]), bucket: 'hour' }).band).toBe(false)
  })
  it('reads the site clock in its zone', () => {
    expect(siteNow('UTC', new Date('2026-10-16T09:30:00Z'))).toBe('2026-10-16T09:30')
    expect(siteNow('Asia/Tokyo', new Date('2026-10-16T20:00:00Z'))).toBe('2026-10-17T05:00')
  })
})

describe('the period before on the chart', () => {
  const days = (xs: number[]): Point[] => xs.map((visitors, d) => ({ t: `2026-10-${String(d + 1).padStart(2, '0')}T00:00`, visitors, pageviews: visitors }))
  const result = (xs: number[]): Result => ({ ...res([]), series: days(xs) })
  const cur = [120, 130, 90, 150]
  const before = [100, 100, 100, 100]

  it('lines each bucket up with the same bucket of the report the line comes from', () => {
    const c = chartOf({ cur: result(cur), prev: result(before), bucket: 'day', against: 'last month' })
    expect(c.compare?.vals).toEqual(before)
    expect(c.points.map((p) => p.was)).toEqual(before)
    expect(c.points[3].delta).toBe(50)
  })
  it('works out how the period stands against the one before, from the buckets that are over', () => {
    const c = chartOf({ cur: result(cur), prev: result(before), bucket: 'day', against: 'last month' })
    expect(c.compare?.pct).toBe(23)
    expect(chartOf({ cur: result([50, 50]), prev: result([100, 100]), bucket: 'day', against: 'last month' }).compare?.pct).toBe(-50)
  })
  it('leaves out the bucket still going', () => {
    const c = chartOf({ cur: result([100, 100, 10]), prev: result([100, 100, 100]), bucket: 'day', against: 'last month', nowT: '2026-10-03T09:00' })
    expect(c.compare?.pct).toBe(0)
    expect(c.points[2].delta).toBeNull()
  })
  it('asks for nothing when no comparison is asked for', () => {
    const c = chartOf({ cur: result(cur), prev: result(before), bucket: 'day' })
    expect(c.compare).toBeNull()
  })
})

describe('a week by the hour against a week by the day', () => {
  const hourly = (n: number, v: number): Point[] => Array.from({ length: n }, (_, i) => ({ t: `2026-10-${String(10 + Math.floor(i / 24)).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}:00`, visitors: v, pageviews: v }))
  const daily = (n: number, v: number): Point[] => Array.from({ length: n }, (_, i) => ({ t: `2026-10-${String(3 + i).padStart(2, '0')}T00:00`, visitors: v, pageviews: v }))
  const result = (series: Point[]): Result => ({ ...res([]), series })
  it('draws no dashed line, no change and no band from mixed buckets', () => {
    const c = chartOf({ cur: result(hourly(168, 100)), prev: result(daily(7, 1800)), against: 'last week', bucket: 'hour' })
    expect(c.compare).toBeNull()
    expect(c.band).toBe(false)
    expect(c.points.every((p) => p.was === null && p.delta === null)).toBe(true)
  })
  it('draws both from the same buckets, with a true change', () => {
    const c = chartOf({ cur: result(hourly(168, 120)), prev: result(hourly(168, 100)), against: 'last week', bucket: 'hour' })
    expect(c.compare?.vals).toHaveLength(168)
    expect(c.compare?.pct).toBe(20)
    expect(c.points[5].was).toBe(100)
  })
  it('a month by the day against a month by the day lines up', () => {
    const c = chartOf({ cur: result(daily(30, 90)), prev: result(daily(30, 100)), against: 'last month', bucket: 'day' })
    expect(c.compare?.vals).toHaveLength(30)
    expect(c.compare?.pct).toBe(-10)
  })
})
