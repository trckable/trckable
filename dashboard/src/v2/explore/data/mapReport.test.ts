import { describe, expect, it } from 'vitest'
import type { KPIs, Money, Report, Result } from '../../../lib/api'
import { appChip, appShare, mapEngage, mapOverview, mapTable, mapTops, optionsOf } from './mapReport'

const kpis = (visitors: number, extra: Partial<KPIs> = {}): KPIs => ({ visitors, sessions: visitors, pageviews: visitors * 2, bounce_rate: 0.45, avg_session_s: 60, views_per_session: 2, new_visitor_share: 0.5, ...extra })
const hours = (xs: number[]) => xs.map((visitors, h) => ({ t: `2026-10-16T${String(h).padStart(2, '0')}:00`, visitors, pageviews: visitors * 2 }))
const result = (visitors: number, o: Partial<Result> = {}): Result => ({ approximate: false, kpis: kpis(visitors), series: hours([1, 2, 3, 4]), dims: {}, goals: null, ...o })
const report = (cur: Result, prev?: Result): Report => ({ site: 's', timezone: 'UTC', bucket: 'hour', from: '2026-10-16', to: '2026-10-16', current: cur, previous: prev })
const money = (revenue: number): Money => ({ currency: 'USD', exponent: 2, revenue, refunds: 0, payments: 2, customers: 2, paying_visitors: 2, conversion: 0.01, revenue_per_visitor: 1, new_revenue: revenue, renewal_revenue: 0, new_gross: 0, upgrade_gross: 0, renewal_gross: 0, unattributed: 0, unconverted: 0 })
const none = { uptime: null, now: '2026-10-16' }

describe('the visit tiles and the entry and exit tables', () => {
  it('says engaged visits, pages per visit and time on site against the period before', () => {
    const o = mapOverview(report(result(100, { kpis: kpis(100, { avg_session_s: 90 }) }), result(100)), none)
    expect(o.visits.map((k) => k.icon)).toEqual(['spark', 'layers', 'clock'])
    expect(o.visits[0]).toMatchObject({ val: '55', tag: '≈ same' })
    expect(o.visits[2]).toMatchObject({ val: '1m 30s', tag: '+50%', tone: 'up' })
  })
  it('gives entry and exit rows the share of their visits that left after one page', () => {
    const rows = [{ value: '/a', visitors: 10, sessions: 12, bounce_rate: 0.25 }, { value: '/b', visitors: 5 }]
    const t = mapTable('entries', report(result(15, { dims: { entry_page: rows } })))
    expect(t.rows.map((r) => [r.val, r.br])).toEqual([['/a', 0.25], ['/b', undefined]])
    expect(mapTable('pages', report(result(15, { dims: { page: rows } }))).rows[0]?.br).toBeUndefined()
  })
})

describe('the overview', () => {
  it('has four cards: people, views without a goal, uptime without revenue, and who left', () => {
    const o = mapOverview(report(result(100), result(100)), none)
    expect(o.kcs.map((k) => k.icon)).toEqual(['people', 'eye', 'uptime', 'leave'])
    expect(o.kcs[0]).toMatchObject({ val: '100', note: { c: '', t: '≈ same' } })
  })
  it('says how far people are from usual against the period before', () => {
    const o = mapOverview(report(result(200), result(100)), none)
    expect(o.kcs[0]).toMatchObject({ note: { c: 'up', t: '2× vs usual' }, st: '' })
    expect(mapOverview(report(result(40), result(100)), none).kcs[0]).toMatchObject({ note: { c: 'dn' }, st: 'dn' })
  })
  it('says nothing against any period when the comparison is off', () => {
    const cur = result(200, { goals: [{ value: 'signup', label: 'signed up', visitors: 12 }], money: money(30500) })
    const o = mapOverview(report(cur, result(100)), { ...none, money: (m) => `$${m / 100}`, off: true })
    expect(o.kcs.map((k) => k.icon)).toEqual(['people', 'goal', 'sales', 'leave'])
    expect(o.kcs.map((k) => k.note)).toEqual([{ c: '', t: '' }, { c: '', t: '' }, { c: '', t: '' }, { c: '', t: '' }])
    const down = mapOverview(report(result(40), result(100)), { ...none, off: true })
    expect(down.kcs.map((k) => k.st)).toEqual(['', '', '', ''])
    expect(mapOverview(report(result(40), result(100)), none).kcs[0].st).toBe('dn')
    expect(mapOverview(report(result(200), result(100)), none).kcs[0].note.t).toBe('2× vs usual')
  })
  it('names the first goal that anyone reached, and puts money in the third place when it is on', () => {
    const cur = result(100, { goals: [{ value: 'signup', label: 'signed up', visitors: 12 }], money: money(30500) })
    const o = mapOverview(report(cur, result(100)), { ...none, money: (m) => `$${m / 100}` })
    expect(o.kcs[1]).toMatchObject({ icon: 'goal', label: 'Signed up', val: '12' })
    expect(o.kcs[2]).toMatchObject({ icon: 'sales', val: '$305', unit: 'net' })
  })
  it('tells the people of a long period on a site without cookies as counted once per day', () => {
    expect(mapOverview(report(result(100)), { ...none, once: true }).kcs[0]).toMatchObject({ icon: 'people', unit: 'counted once per day' })
    expect(mapOverview(report(result(100)), none).kcs[0]).not.toHaveProperty('unit')
  })
  it('says what the incident record found', () => {
    const o = mapOverview(report(result(100)), { ...none, uptime: { pct: 99.5, down: [{ from: '11:40', to: '12:03', min: 23 }], lost: 1380 } })
    expect(o.kcs[2]).toMatchObject({ icon: 'uptime', val: '99.50%', note: { c: 'dn', t: 'down 23 min' }, st: 'dn' })
    expect(o.down).toHaveLength(1)
    expect(mapOverview(report(result(100)), none).kcs[2]).toMatchObject({ val: '–', note: { t: 'checks are off' } })
  })
  it('has a shape of the period only when the series has two points or more', () => {
    const o = mapOverview(report(result(100)), none)
    expect(o.shape).toEqual({ why: null })
    expect(o.per).toBe('hour')
    expect(mapOverview(report(result(100, { series: hours([5]) })), none).shape).toBeNull()
  })
  it('shows a dash for who left when there were too few visits to say', () => {
    expect(mapOverview(report(result(5)), none).kcs[3].val).toBe('–')
  })
})

describe('the tables', () => {
  const cur = result(100, {
    dims: {
      page: [
        { value: '/', visitors: 60 },
        { value: '/pricing', visitors: 40 },
      ],
      country: [{ value: 'DE', visitors: 30 }],
      channel: [{ value: 'Search', visitors: 20 }],
      referrer: [{ value: 'www.google.com', visitors: 20 }],
    },
  })
  const rep = report(cur, result(100, { dims: { page: [{ value: '/', visitors: 20 }] } }))
  it('lists the pages against the period before', () => {
    const t = mapTable('pages', rep)
    expect(t.dim).toBe('page')
    expect(t.rows[0]).toMatchObject({ val: '/', v: 60, c: 20, st: 'up' })
  })
  it('says a country by its name and its code, a source by its host', () => {
    expect(mapTable('countries', rep).rows[0]).toMatchObject({ name: 'Germany', code: 'DE' })
    expect(mapTable('sources', rep)).toMatchObject({ dim: 'referrer' })
    expect(mapTable('sources', rep).rows[0].name).toBe('google.com')
  })
  it('lists Direct among the sources, from the channels, since a direct visit has no referrer', () => {
    const direct = result(10, { dims: { referrer: [{ value: 'google.com', visitors: 4 }], channel: [{ value: 'Direct', visitors: 6 }, { value: 'Search', visitors: 4 }] } })
    expect(mapTable('sources', report(direct)).rows.map((x) => [x.val, x.name, x.v])).toEqual([['', 'Direct', 6], ['google.com', 'google.com', 4]])
  })
  it('has rows that only read for browsers, and nothing for a tab that is not a table', () => {
    expect(mapTable('browsers', rep).dim).toBeUndefined()
    expect(mapTable('overview', rep).rows).toEqual([])
  })
  it('gives each filter the values the period saw', () => {
    const o = optionsOf(cur)
    expect(o.page?.map((x) => x.val)).toEqual(['/', '/pricing'])
    expect(o.country?.[0]).toEqual({ val: 'DE', name: 'Germany' })
    expect(o.device).toEqual([])
  })
})

describe('what a table says it is out of', () => {
  it('carries the period\'s people, so a share is of them and not of the rows on show', () => {
    const cur = result(200, { dims: { country: [{ value: 'DE', visitors: 40 }, { value: 'US', visitors: 20 }] } })
    expect(mapTable('countries', report(cur)).of).toBe(200)
    expect(mapOverview(report(cur), none).of).toBe(200)
    expect(mapTable('overview', report(cur)).of).toBe(200)
  })
  it('draws no line for uptime: the record has no curve, and made-up points would pass for one', () => {
    const o = mapOverview(report(result(100)), { ...none, uptime: { pct: 100, down: [], lost: 0 } })
    expect(o.kcs[2]).toMatchObject({ icon: 'uptime', val: '100.00%', vals: [] })
  })
  it('gives no revenue columns to a breakdown the report does not attribute sales to', () => {
    const cur = result(100, { dims: { region: [{ value: 'Bavaria', visitors: 40 }], country: [{ value: 'DE', visitors: 40, revenue: 0 }] }, money: money(30500) })
    expect(mapTable('regions', report(cur)).rows[0].rev).toBeUndefined()
    expect(mapTable('regions', report(cur)).rows[0].cust).toBeUndefined()
    // A breakdown it does attribute them to shows a real zero.
    expect(mapTable('countries', report(cur)).rows[0]).toMatchObject({ rev: 0, cust: 0 })
  })
})

describe('the deep tables', () => {
  const dims = { region: [{ value: 'Bavaria', visitors: 40 }], city: [{ value: 'Munich', visitors: 30 }], exit_page: [{ value: '/pricing', visitors: 20 }], group: [{ value: '/blog', visitors: 50 }], language: [{ value: 'de', visitors: 60 }], browser_version: [{ value: 'Chrome 120', visitors: 10 }], screen: [{ value: '1025–1440', visitors: 15 }], source: [{ value: 'newsletter', visitors: 12 }], medium: [{ value: 'email', visitors: 12 }] }
  const tabs = ['regions', 'cities', 'exits', 'groups', 'languages', 'bversion', 'screens', 'utmsource', 'medium'] as const
  it('has a table for each breakdown only the deep report has, and a tap on a row filters by it', () => {
    const t = Object.fromEntries(tabs.map((k) => [k, mapTable(k, report(result(100, { dims })))]))
    expect(Object.entries(t).map(([k, v]) => [k, v.rows.length, v.dim])).toEqual([['regions', 1, 'region'], ['cities', 1, 'city'], ['exits', 1, 'exit_page'], ['groups', 1, 'group'], ['languages', 1, 'language'], ['bversion', 1, 'browser_version'], ['screens', 1, 'screen'], ['utmsource', 1, 'source'], ['medium', 1, 'medium']])
  })
  it('gives each row its customers and revenue where payments are connected, and none to pages and sections', () => {
    const cur = result(100, { dims: { ...dims, country: [{ value: 'DE', visitors: 40 }] }, money: money(30500), revenue_dims: { country: [{ value: 'DE', visitors: 40, customers: 2, revenue: 30500 }], group: [{ value: '/blog', visitors: 50, customers: 1, revenue: 100 }] } })
    expect(mapTable('countries', report(cur)).rows[0]).toMatchObject({ cust: 2, rev: 30500 })
    expect(mapTable('groups', report(cur)).rows[0].rev).toBeUndefined()
    const own = result(100, { dims: { country: [{ value: 'DE', visitors: 40, customers: 1, revenue: 8700 }, { value: 'US', visitors: 30, customers: 1, revenue: 21800 }] }, money: money(30500) })
    const rows = mapTable('countries', report(own)).rows
    expect(rows.reduce((p, x) => p + (x.rev ?? 0), 0)).toBe(30500)
    expect(mapTable('countries', report(result(100, { dims: { country: [{ value: 'DE', visitors: 40 }] } }))).rows[0].rev).toBeUndefined()
  })
})


describe('the shape of the period against the one before', () => {
  const day = (i: number, visitors: number) => ({ t: `2026-10-${String(i + 1).padStart(2, '0')}T00:00`, visitors, pageviews: visitors })
  const series = (xs: number[]) => xs.map((v, i) => day(i, v))
  it('says nothing about a comparison that can be drawn', () => {
    const r = report({ ...result(100), series: series([5, 6, 7, 8]) }, { ...result(100), series: series([4, 4, 4, 4]) })
    expect(mapOverview(r, { ...none, against: 'last month' }).shape?.why).toBeNull()
  })
  it('says why when the period before has too little behind it', () => {
    const r = report({ ...result(100), series: series([5, 6, 7, 8]) }, { ...result(100), series: series([4]) })
    expect(mapOverview(r, { ...none, against: 'last month' }).shape?.why).toEqual(expect.any(String))
  })
})

describe('the signups column', () => {
  const dims = { country: [{ value: 'DE', visitors: 40, signups: 3 }, { value: 'US', visitors: 30 }], region: [{ value: 'Bavaria', visitors: 40, signups: 2 }], group: [{ value: '/blog', visitors: 50 }] }
  it('gives each row its signups when the site has a signup goal, a zero where nobody signed up', () => {
    const cur = result(100, { dims, signup: { goal: 'signup', visitors: 5 } })
    expect(mapTable('countries', report(cur)).rows.map((r) => r.su)).toEqual([3, 0])
    expect(mapTable('regions', report(cur)).rows[0].su).toBe(2)
  })
  it('gives none without a signup goal, and none to a section', () => {
    expect(mapTable('countries', report(result(100, { dims }))).rows[0].su).toBeUndefined()
    expect(mapTable('groups', report(result(100, { dims, signup: { goal: 'signup', visitors: 5 } }))).rows[0].su).toBeUndefined()
  })
})

describe('the tech leaders', () => {
  it('names the device, browser and system most people used, with their share of the people', () => {
    const cur = result(100, { dims: { device: [{ value: 'Mobile', visitors: 30 }, { value: 'Desktop', visitors: 70 }], browser: [{ value: 'Safari', visitors: 55 }], os: [{ value: 'iOS', visitors: 40 }, { value: 'macOS', visitors: 41 }] } })
    expect(mapTops(report(cur))).toEqual([
      { dim: 'device', val: 'Desktop', share: 0.7 },
      { dim: 'browser', val: 'Safari', share: 0.55 },
      { dim: 'os', val: 'macOS', share: 0.41 },
    ])
  })
  it('leaves out a kind the period has no rows for', () => {
    expect(mapTops(report(result(100, { dims: { device: [{ value: 'Desktop', visitors: 10 }] } }))).map((t) => t.dim)).toEqual(['device'])
    expect(mapTops(report(result(0)))).toEqual([])
  })
})

describe('how people read', () => {
  const scroll = (avg: number, reached: number) => ({ samples: 50, avg, reached: [0.9, 0.7, reached, 0.2] as [number, number, number, number] })
  it('gives five numbers, each against the period before', () => {
    const now = { kpis: kpis(100, { sessions: 100, bounce_rate: 0.4, avg_session_s: 90, views_per_session: 3 }), scroll: scroll(60, 0.3) }
    const was = { kpis: kpis(100, { sessions: 100, bounce_rate: 0.5, avg_session_s: 60, views_per_session: 2 }), scroll: scroll(40, 0.2) }
    const e = mapEngage(now, was)
    expect(e.map((k) => [k.label, k.val, k.tag, k.tone])).toEqual([
      ['Avg scroll', '60%', '+50%', 'up'],
      ['Avg time', '1m 30s', '+50%', 'up'],
      ['Deep scroll (75%+)', '30%', '+50%', 'up'],
      ['Engaged visits', '60', '+20%', 'up'],
      ['Pages per visit', '3.0', '+50%', 'up'],
    ])
    expect(e[0].detail).toBe('before 40%')
  })
  it('says a dash for what was not measured, and no change without a period before', () => {
    const e = mapEngage({ kpis: kpis(100) })
    expect(e[0]).toMatchObject({ val: '–', tag: '' })
    expect(e[2]).toMatchObject({ val: '–', tag: '' })
    expect(e[1].tag).toBe('')
    const none = mapEngage({ kpis: kpis(0, { sessions: 0 }) })
    expect(none.every((k) => k.val === '–')).toBe(true)
  })
})

describe('how people open the site', () => {
  const devices = [{ value: 'Desktop', visitors: 50 }, { value: 'Mobile', visitors: 40 }, { value: 'Tablet', visitors: 10 }]
  const apps = [
    { value: 'Desktop', visitors: 50 },
    { value: 'iOS|browser', visitors: 24 },
    { value: 'Android|browser', visitors: 6 },
    { value: 'instagram', visitors: 6 },
    { value: 'iOS|app', visitors: 4 },
    { value: 'Android|app', visitors: 6 },
    { value: 'Desktop|app', visitors: 4 },
  ]

  it('names the ways, busiest first, once an app visit exists; the device rows stay as they were', () => {
    const t = mapTable('devices', report(result(100, { dims: { device: devices, device_app: apps } })))
    expect(t.how?.map((h) => [h.key, h.name, h.v])).toEqual([
      ['Desktop', 'Desktop', 50],
      ['iOS|browser', 'iOS browser', 24],
      ['Android|browser', 'Android browser', 6],
      ['instagram', 'Instagram', 6],
      ['Android|app', 'Android app', 6],
      ['iOS|app', 'iOS app', 4],
      ['Desktop|app', 'Desktop app', 4],
    ])
    expect(t.rows.map((r) => r.val)).toEqual(['Desktop', 'Mobile', 'Tablet'])
  })

  it('shows nothing while every visit came by a browser or a desktop', () => {
    const only = [{ value: 'Desktop', visitors: 50 }, { value: 'iOS|browser', visitors: 40 }, { value: 'Android|browser', visitors: 10 }]
    expect(mapTable('devices', report(result(100, { dims: { device: devices, device_app: only } }))).how).toBeUndefined()
  })

  it('counts the people who used the site\'s own app, never a social app', () => {
    expect(appShare(apps, 100)).toBeCloseTo(0.14)
    expect(appShare([{ value: 'instagram', visitors: 30 }], 100)).toBe(0)
    expect(appShare(apps, 0)).toBe(0)
  })

  it('puts a line under the people number only from 5% of people', () => {
    expect(appChip([{ value: 'iOS|app', visitors: 5 }], 100).chip).toEqual({ text: '5% used your app', dim: 'app', value: 'app' })
    expect(appChip([{ value: 'iOS|app', visitors: 4 }], 100).chip).toBeUndefined()
    expect(appChip(null, 100)).toEqual({})
    const o = mapOverview(report(result(100, { dims: { device_app: apps } })), { uptime: null, now: '2026-09-27' })
    expect(o.kcs[0].chip?.text).toBe('14% used your app')
    expect(mapOverview(report(result(100, { dims: { device_app: [] } })), { uptime: null, now: '2026-09-27' }).kcs[0].chip).toBeUndefined()
  })

  it('knows the opened-in filter as a value of the period, named the way people say it', () => {
    const o = optionsOf(result(100, { dims: { device_app: apps } }))
    expect(o.device_app?.find((x) => x.val === 'iOS|app')?.name).toBe('iOS app')
  })
})
