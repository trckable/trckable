// The sample site's customers are invented people whose totals are the Money numbers of the same period.
import { describe, expect, it } from 'vitest'
import { END, SITES } from './data'
import { customerDetail, customerList } from './customers'
import { buildWorld } from './engine'
import { dateOf, dayIndex, reportOf, type Ctx } from './report'

const w = buildWorld('hn')
const c: Ctx = { w, nowAbs: END * 1440 + w.sc.now, conn: { rev: true, search: false, goals: true, uptime: true, alerts: true } }
const site = SITES.find((s) => s.money && w.data[s.id].sales.length > 0) ?? SITES[0]
const q = { from: dateOf(c, END - 13), to: dateOf(c, END), filters: [] }
const [a, b] = [dayIndex(c, q.from) * 1440, (dayIndex(c, q.to) + 1) * 1440]

describe('the fixture customers', () => {
  const all = customerList(c, site, a, b, [], 1000, 0)
  const money = reportOf(c, site.id, q).current.money
  it('add up to the period\'s revenue and count the period\'s customers', () => {
    expect(all.customers.length).toBeGreaterThan(0)
    expect(all.total).toBe(money?.customers)
    expect(all.customers.reduce((n, x) => n + x.spent, 0)).toBe(money?.revenue)
  })
  it('agree with Money on every site and every single day, each customer once, dated by their payments', () => {
    for (const s of SITES.filter((v) => v.money)) {
      for (let d = END - 20; d <= END; d++) {
        const day = { from: dateOf(c, d), to: dateOf(c, d), filters: [] }
        const span = [dayIndex(c, day.from) * 1440, (dayIndex(c, day.to) + 1) * 1440] as const
        const list = customerList(c, s, ...span, [], 1000, 0)
        const m = reportOf(c, s.id, day).current.money
        expect([s.id, day.from, list.total]).toEqual([s.id, day.from, m?.customers ?? 0])
        expect(new Set(list.customers.map((x) => x.id)).size).toBe(list.total)
        for (const x of list.customers) {
          const at = customerDetail(c, s, ...span, [], x.id)?.payments.map((p) => p.at).sort() ?? []
          expect([x.first_seen, x.last_order]).toEqual([at[0], at[at.length - 1]])
        }
      }
    }
  })
  it('come biggest spender first, in pages', () => {
    const spent = all.customers.map((x) => x.spent)
    expect(spent).toEqual([...spent].sort((p, r) => r - p))
    expect(customerList(c, site, a, b, [], 5, 0).customers).toHaveLength(Math.min(5, all.total))
    expect(customerList(c, site, a, b, [], 5, 2).customers.map((x) => x.id)).toEqual(all.customers.slice(2, 7).map((x) => x.id))
  })
  it('are invented: example.com addresses only, and each opens with its payments', () => {
    const one = customerDetail(c, site, a, b, [], all.customers[0].id)
    expect(one?.email).toMatch(/@example\.com$/)
    expect(one?.payments.reduce((n, p) => n + p.amount, 0)).toBe(all.customers[0].spent)
    expect(customerDetail(c, site, a, b, [], 'cu_none')).toBeNull()
  })
})
