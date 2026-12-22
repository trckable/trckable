import { describe, expect, it } from 'vitest'
import type { Report, Result } from '../../lib/api'
import type { Briefing } from './types'
import { mailOf } from './mailOf'

const rows = (o: [string, number][]) => o.map(([value, v]) => ({ value, visitors: v, pageviews: v * 2 }))
const result = (visitors: number, referrers: [string, number][]): Result =>
  ({ approximate: false, kpis: { visitors, pageviews: visitors * 2, sessions: visitors, bounce_rate: 0.4 }, series: [], dims: { referrer: rows(referrers), entry_page: [], page: [], country: [], device: [] }, goals: [], money: { revenue: 0 } }) as unknown as Result
const kcs = [{ icon: 'people', label: 'People', val: '300', note: { t: '+50%', c: 'up' }, vals: [1, 2], st: '' }]
const model = (r: Report) => ({ kcs, per: 'day', shape: null, down: [], lost: 0, pages: [], sources: [], visits: [], of: 0, report: r }) as unknown as Briefing

describe('the daily email lines', () => {
  it('says the sentence, the figures, and the biggest changes of the same numbers', () => {
    const m = mailOf(model({ current: result(300, [['a.com', 250], ['b.com', 50]]), previous: result(200, [['a.com', 150], ['b.com', 50]]) } as unknown as Report))
    expect(m.headline).toContain('50%')
    expect(m.facts).toEqual([{ n: '300', u: 'people', t: '+50%' }])
    expect(m.claims).toEqual(['a.com: 150 → 250'])
  })
  it('asks for a period to compare when there is none before', () => {
    expect(mailOf(model({ current: result(300, []) } as unknown as Report)).claims).toEqual([])
  })
})
