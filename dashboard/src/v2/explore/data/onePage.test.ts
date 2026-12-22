import { describe, expect, it } from 'vitest'
import type { Report, Result } from '../../../lib/api'
import type { Customer } from '../../../features/extras/extrasApi'
import { axisOf, customerRows, funnelRows, mapNumbers, reportRows } from './onePage'
import { mapTable } from './mapReport'

const kpis = { visitors: 100, sessions: 120, pageviews: 300, bounce_rate: 0.4, avg_session_s: 60, views_per_session: 2.5, new_visitor_share: 0.5 }
const series = [0, 1, 2].map((i) => ({ t: `2026-09-0${i + 1}T00:00`, visitors: 10 + i, pageviews: 20, revenue: 100 * i, bounce_rate: 0.4 }))
const result = (o: Partial<Result> = {}): Result => ({ kpis, series, dims: {}, ...o }) as Result
const report = (cur: Partial<Result> = {}, prev?: Partial<Result>): Report => ({ current: result(cur), previous: prev ? result(prev) : undefined }) as Report
const money = (m: number) => `$${m / 100}`

describe('mapNumbers', () => {
  it('has People and One page only for a site with neither payments nor a signup', () => {
    expect(mapNumbers(report(), { money }).map((n) => n.key)).toEqual(['people', 'leave'])
  })
  it('leaves Signed up out until the site has a signup, and Money until payments are connected', () => {
    const r = report({ signup: { goal: 'signup', visitors: 7 }, money: { revenue: 5000 } as Result['money'] })
    const nums = mapNumbers(r, { money })
    expect(nums.map((n) => n.key)).toEqual(['people', 'signups', 'money', 'leave'])
    expect(nums.find((n) => n.key === 'money')?.val).toBe('$50')
    expect(mapNumbers(r, {}).map((n) => n.key)).not.toContain('money')
  })
  it('draws Signed up per day, and the period before, from the report', () => {
    const per = (n: number) => [0, 1, 2].map((i) => ({ ...series[i], signups: n + i }))
    const r = report({ signup: { goal: 'signup', visitors: 7 }, series: per(2) }, { signup: { goal: 'signup', visitors: 5 }, series: per(1) })
    const n = mapNumbers(r, { money }).find((x) => x.key === 'signups')
    expect(n?.series).toEqual([2, 3, 4])
    expect(n?.was).toEqual([1, 2, 3])
  })
  it('says no signup number when the site counts none, never a zero', () => {
    expect(mapNumbers(report({ signup: undefined }), { money }).some((n) => n.key === 'signups')).toBe(false)
  })
  it('hides One page only while there are too few visits to say', () => {
    expect(mapNumbers(report({ kpis: { ...kpis, sessions: 5 } }), { money }).map((n) => n.key)).toEqual(['people'])
  })
  it('keeps the line per day and the one before, and says the change only against a base worth it', () => {
    const base = mapNumbers(report({}, { kpis: { ...kpis, visitors: 50 } }), { money })[0]
    expect(base.tag).toBe('+100%')
    expect(base.series).toEqual([10, 11, 12])
    expect(base.was).toEqual([10, 11, 12])
    const thin = mapNumbers(report({}, { kpis: { ...kpis, visitors: 5 } }), { money })[0]
    expect(thin.tag).toBe('')
  })
  it('says nothing of the period before when the comparison is off', () => {
    const n = mapNumbers(report({}, { kpis: { ...kpis, visitors: 50 } }), { money, off: true })[0]
    expect(n.tag).toBe('')
    expect(n.was).toEqual([])
  })
})

describe('the channel table', () => {
  it('lists the channels with people, Direct included, and filters by channel', () => {
    const r = report({ dims: { channel: [{ value: 'Search', visitors: 60 }, { value: 'Direct', visitors: 30 }, { value: 'AI', visitors: 10 }] } })
    const t = mapTable('channel', r)
    expect(t.dim).toBe('channel')
    expect(t.rows.map((x) => [x.name, x.v])).toEqual([['Search', 60], ['Direct', 30], ['AI assistants', 10]])
  })
})

describe('reportRows', () => {
  it('shows five rows with the widest bar full, and a tap that filters', () => {
    const dims = { page: Array.from({ length: 8 }, (_, i) => ({ value: `/p${i}`, visitors: 80 - i * 10 })) }
    const rows = reportRows('pages', report({ dims }), money)
    expect(rows).toHaveLength(5)
    expect(rows[0]).toMatchObject({ name: '/p0', bar: 1, shown: '80', pick: { dim: 'page', value: '/p0' } })
    expect(rows[1].bar).toBeCloseTo(70 / 80)
  })
  it('turns a visit without a referrer into the Direct channel', () => {
    const dims = { referrer: [{ value: 'google.com', visitors: 5 }], channel: [{ value: 'Direct', visitors: 9 }] }
    const direct = reportRows('sources', report({ dims }), money).find((r) => r.name === 'Direct')
    expect(direct?.pick).toEqual({ dim: 'channel', value: 'Direct' })
  })
  it('shows money rows as money, the biggest first', () => {
    const revenue_dims = { referrer: [{ value: 'a.com', visitors: 0, revenue: 100 }, { value: 'b.com', visitors: 0, revenue: 900 }] }
    const rows = reportRows('earners', report({ revenue_dims }), money)
    expect(rows.map((r) => [r.name, r.shown])).toEqual([['b.com', '$9'], ['a.com', '$1']])
  })
})

describe('funnelRows', () => {
  it('says each step as a share of the first', () => {
    const rows = funnelRows({ steps: [{ name: 'Home', v: 200, c: 0 }, { name: 'Pricing', v: 50, c: 0 }] } as Parameters<typeof funnelRows>[0])
    expect(rows.map((r) => r.shown)).toEqual(['100%', '25%'])
  })
  it('has none for fewer than two steps', () => {
    expect(funnelRows({ steps: [{ name: 'Home', v: 200, c: 0 }] } as Parameters<typeof funnelRows>[0])).toEqual([])
  })
})

describe('the Goals card', () => {
  it('lists goals by count, highest first, whatever order the report has them in', () => {
    const goals = [{ value: 'signup', label: 'Signed up', visitors: 12 }, { value: 'pricing', label: 'Pricing', visitors: 102 }, { value: 'buy', label: 'Buy', visitors: 40 }]
    const rows = reportRows('goals', report({ goals }), money)
    expect(rows.map((r) => r.name)).toEqual(['Pricing', 'Buy', 'Signed up'])
  })
})

describe('the Customers tab', () => {
  const buyer = (id: string, spent: number): Customer => ({ id, spent, orders: 1, first_seen: '2026-10-01T10:00:00Z', last_order: '2026-10-02T10:00:00Z' })
  const list = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => buyer(id, (i + 1) * 1000))
  it('shows the five who paid most, the biggest first, each total as money, and no filter on a tap', () => {
    const rows = customerRows(list, money, (c) => `Name ${c.id}`)
    expect(rows.map((r) => [r.name, r.shown])).toEqual([['Name f', '$60'], ['Name e', '$50'], ['Name d', '$40'], ['Name c', '$30'], ['Name b', '$20']])
    expect(rows[0].bar).toBe(1)
    expect(rows[4].bar).toBeCloseTo(1 / 3)
    expect(rows.every((r) => r.pick === undefined)).toBe(true)
  })
  it('leaves out someone who paid nothing, and has no rows for none', () => {
    expect(customerRows([buyer('z', 0)], money, () => 'Z')).toEqual([])
    expect(customerRows([], money, () => 'Z')).toEqual([])
  })
  it('gives Money rows the mark of their source, as Referrer rows have', () => {
    const revenue_dims = { referrer: [{ value: 'news.ycombinator.com', visitors: 0, revenue: 900 }] }
    expect(reportRows('earners', report({ revenue_dims }), money)[0].row?.val).toBe('news.ycombinator.com')
  })
})

describe('the scale of the chart', () => {
  const usd = { revenue: 7494100, currency: 'USD', exponent: 2 } as unknown as Result['money']
  it('writes money in the currency, never in cents', () => {
    expect(axisOf('money', usd)?.(250000)).toBe('$2.5K')
    expect(axisOf('money', { ...usd, currency: 'JPY', exponent: 0 } as Result['money'])?.(2500)).toContain('2.5K')
  })
  it('writes a share as one, and leaves counts alone', () => {
    expect(axisOf('leave', usd)?.(50)).toBe('50%')
    expect(axisOf('people', usd)).toBeUndefined()
    expect(axisOf('signups', usd)).toBeUndefined()
  })
})
