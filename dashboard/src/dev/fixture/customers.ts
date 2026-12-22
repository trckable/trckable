// The sample site's paying customers: the period's sales gathered into invented people (example.com addresses), so their
// totals add up to the Money numbers of the same period. A customer starts with a new sale; every other sale of the period
// (renewal, upgrade, refund) goes to one of them.
import { CTYS, SRCS } from './data'
import { CHANNEL_OF, REFS, salesIn, type Ctx } from './report'
import type { SiteDef } from './data'

const FIRST = ['Maya', 'Jonas', 'Priya', 'Tomas', 'Elena', 'Noah', 'Amara', 'Felix', 'Sofia', 'Kenji', 'Leila', 'Oscar']
const LAST = ['Okafor', 'Lindqvist', 'Raman', 'Herrera', 'Rossi', 'Bergstrom', 'Diallo', 'Wagner', 'Marin', 'Aoki', 'Haddad', 'Brandt', 'Duarte']

interface Person {
  id: string
  name: string
  email: string
  spent: number
  orders: number
  refunded: number
  first: number
  last: number
  s: number
  cty: number
  payments: { id: string; min: number; amt: number; kind: string }[]
}

/** The period's customers, the biggest spender first. */
export function customersOf(c: Ctx, site: SiteDef, a: number, b: number, filters: Parameters<typeof salesIn>[4]): Person[] {
  const sales = salesIn(c, site, a, b, filters)
  const people: Person[] = []
  const person = (x: (typeof sales)[number]): Person => {
    const i = people.length
    const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 5 + Math.floor(i / FIRST.length)) % LAST.length]}`
    const p: Person = { id: `cu_${x.min}_${i}`, name, email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`, spent: 0, orders: 0, refunded: 0, first: x.min, last: x.min, s: x.s, cty: x.cty, payments: [] }
    people.push(p)
    return p
  }
  const owner = new Map(sales.filter((x) => x.kind === 'new').map((x) => [x, person(x)]))
  const starts = [...people]
  for (const x of sales) {
    const p = owner.get(x) ?? (starts.length ? starts[x.min % starts.length] : (people[0] ?? person(x)))
    p.spent += x.amt * 100
    if (x.amt > 0) p.orders++
    else p.refunded -= x.amt * 100
    p.first = Math.min(p.first, x.min)
    p.last = Math.max(p.last, x.min)
    p.payments.push({ id: `pay_${x.min}_${p.payments.length}`, min: x.min, amt: x.amt * 100, kind: x.kind })
  }
  return people.sort((p, q) => q.spent - p.spent)
}

const iso = (c: Ctx, min: number) => new Date(c.w.start + min * 60000).toISOString()

/** A list answer as the server gives it: a page of customers and how many there are. Every third has no visit linked. */
export function customerList(c: Ctx, site: SiteDef, a: number, b: number, filters: Parameters<typeof salesIn>[4], n: number, offset: number) {
  const all = customersOf(c, site, a, b, filters)
  const customers = all.slice(offset, offset + n).map((p, i) => {
    const linked = (offset + i) % 3 !== 2
    return {
      id: p.id,
      spent: p.spent,
      orders: p.orders,
      ...(p.refunded ? { refunded: p.refunded } : {}),
      ...(linked ? { visitor: (p.first * 7 + p.s).toString(36) } : { name: p.name, known: true }),
      channel: CHANNEL_OF[SRCS[p.s].id],
      referrer: REFS[SRCS[p.s].id],
      country: CTYS[p.cty].id,
      first_seen: iso(c, p.first),
      last_order: iso(c, p.last),
    }
  })
  return { customers, total: all.length, currency: 'USD', exponent: 2 }
}

/** One customer's payments in the period, and who the provider says they are. */
export function customerDetail(c: Ctx, site: SiteDef, a: number, b: number, filters: Parameters<typeof salesIn>[4], id: string) {
  const p = customersOf(c, site, a, b, filters).find((x) => x.id === id)
  if (!p) return null
  return { name: p.name, email: p.email, payments: p.payments.map((x) => ({ id: x.id, at: iso(c, x.min), amount: x.amt, kind: x.kind })), licenses: [] }
}
