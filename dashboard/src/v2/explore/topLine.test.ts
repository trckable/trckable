import { describe, expect, it } from 'vitest'
import type { FunnelResult, Report } from '../../lib/api'
import type { Insight } from '../../features/extras/extrasApi'
import { funnelDrop, running, topLine, type TopInput } from './topLine'

const usd = (n: number) => `$${(n / 100).toFixed(2)}`

const step = (value: string, visitors: number, kind: FunnelResult['kind'] = 'page'): FunnelResult => ({ kind, value, visitors, rate: 0, of_total: 0, median_s: 0, dropped: 0 })

const kpis = { visitors: 900, sessions: 900, pageviews: 0, bounce_rate: 0, avg_session_s: 0, views_per_session: 0, new_visitor_share: 0 }

/** A report with an earlier period of `was` people (none when `was` is null); `cut` is a period still running: its earlier one is cut and the whole of it is previous_series. */
const report = (was: number | null = 1000, cut = false): Report =>
  ({
    site: 's',
    timezone: 'UTC',
    bucket: 'day',
    from: '2026-12-01',
    to: '2026-12-07',
    current: { kpis, series: [], dims: {} },
    ...(was === null ? {} : { previous: { kpis: { ...kpis, visitors: was }, series: [], dims: {} } }),
    ...(cut ? { previous_series: [] } : {}),
  }) as unknown as Report

const move: Insight = { kind: 'source_move', dim: 'channel', value: 'Social', now: 900, was: 600, change: 0.5 }
const drop: Insight = { kind: 'conversion_drop', dim: 'entry_page', value: '/pricing', now: 1204, was: 1100, rate: 0.031, was_rate: 0.051 }
const fresh: Insight = { kind: 'new_referrer', dim: 'referrer', value: 'linkedin.com', now: 463 }
const money: Insight = { kind: 'top_revenue', dim: 'channel', value: 'Email', now: 500, per_visitor: 444, times: 1.9 }

// The report ends 7 December: a day after it, the period is over.
const after = new Date('2026-12-08T12:00:00Z')
const input = (o: Partial<TopInput> = {}): TopInput => ({ report: report(), insights: [], filtered: false, now: after, money: usd, ...o })

// Pricing: 1000 reached it now and 1000 before. 84 go on now (8.4%), 190 before (19%).
const funnel = (reachedNow = 1000, goOnNow = 84, reachedWas = 1000, goOnWas = 190) => ({
  now: [step('/pricing', reachedNow), step('signup', goOnNow, 'goal')],
  before: [step('/pricing', reachedWas), step('signup', goOnWas, 'goal')],
})

describe('the top line, funnel', () => {
  it('says the step where fewer go on, with the card’s own shares', () => {
    expect(topLine(input({ funnel: funnel() }))).toEqual({ kind: 'funnel', text: 'Fewer people go on from /pricing: 8.4%, it was 19%', open: { to: 'funnel' } })
  })

  it('uses a step’s label as the card does', () => {
    const f = funnel()
    f.now[0] = { ...f.now[0], label: 'Pricing' }
    expect(topLine(input({ funnel: f }))?.text).toBe('Fewer people go on from Pricing: 8.4%, it was 19%')
  })

  it('needs a fall of 30%: just under says nothing, just over says it', () => {
    // 19% before; a fall of 30% is 13.3%, so 134 of 1000 (13.4%) has not fallen enough and 133 (13.3%) has.
    expect(topLine(input({ funnel: funnel(1000, 134) }))).toBeNull()
    expect(topLine(input({ funnel: funnel(1000, 133) }))?.kind).toBe('funnel')
    expect(topLine(input({ funnel: funnel(1000, 132) }))?.kind).toBe('funnel')
  })

  it('needs 200 people at the step in both periods: 199 says nothing, 200 does', () => {
    expect(topLine(input({ funnel: funnel(199, 10, 1000, 190) }))).toBeNull()
    expect(topLine(input({ funnel: funnel(200, 10, 1000, 190) }))?.kind).toBe('funnel')
    expect(topLine(input({ funnel: funnel(1000, 84, 199, 38) }))).toBeNull()
    expect(topLine(input({ funnel: funnel(1000, 84, 200, 38) }))?.kind).toBe('funnel')
  })

  it('says nothing for a share that rose, held, or had nothing before', () => {
    expect(topLine(input({ funnel: funnel(1000, 250, 1000, 190) }))).toBeNull()
    expect(topLine(input({ funnel: funnel(1000, 190, 1000, 190) }))).toBeNull()
    expect(topLine(input({ funnel: funnel(1000, 0, 1000, 0) }))).toBeNull()
  })

  it('takes the deepest fall of several, and ignores a paid step', () => {
    const now = [step('/a', 1000), step('/b', 600), step('/c', 100), step('paid', 1, 'paid')]
    const before = [step('/a', 1000), step('/b', 900), step('/c', 600), step('paid', 40, 'paid')]
    // /a to /b: 60% against 90%, a third less; /b to /c: 17% against 67%, three quarters less.
    expect(funnelDrop(now, before)?.step.value).toBe('/b')
    expect(funnelDrop([step('/a', 1000), step('paid', 1, 'paid')], [step('/a', 1000), step('paid', 500, 'paid')])).toBeNull()
  })

  it('does not compare steps that are not the same step', () => {
    const f = funnel()
    f.before[1] = step('other', 190, 'goal')
    expect(topLine(input({ funnel: f }))).toBeNull()
  })

  it('says nothing from a period still running, whichever way it is compared, and on its last day', () => {
    // The earlier period is cut on the page when it is the one before, but compared with the year before or a chosen period there is no previous_series: the period still runs.
    const now = new Date('2026-12-07T12:00:00Z')
    expect(topLine(input({ now, report: report(1000, true), funnel: funnel() }))).toBeNull()
    expect(topLine(input({ now, report: report(1000, false), funnel: funnel() }))).toBeNull()
    expect(topLine(input({ now: new Date('2026-12-05T12:00:00Z'), funnel: funnel() }))).toBeNull()
    expect(topLine(input({ now, report: report(1000, false), funnel: funnel(), insights: [move] }))?.kind).toBe('source_move')
    expect(topLine(input({ now: after, funnel: funnel() }))?.kind).toBe('funnel')
  })

  it('reads today in the site’s zone, not the reader’s', () => {
    const late = new Date('2026-12-07T23:30:00Z') // 8 December in Auckland, still the 7th in London
    const inZone = (timezone: string): Report => ({ ...report(), timezone })
    expect(running(inZone('Europe/London'), late)).toBe(true)
    expect(running(inZone('Pacific/Auckland'), late)).toBe(false)
  })
})

describe('the top line, the server’s insights', () => {
  it('words each kind as Highlights does and opens its filter', () => {
    expect(topLine(input({ insights: [drop] }))).toEqual({ kind: 'conversion_drop', text: '/pricing converts 3.1%, was 5.1%', open: { to: 'filter', dim: 'entry_page', value: '/pricing' } })
    expect(topLine(input({ insights: [move] }))).toEqual({ kind: 'source_move', text: 'Social up 50% · 600 → 900 people', open: { to: 'filter', dim: 'channel', value: 'Social' } })
    expect(topLine(input({ insights: [fresh] }))).toEqual({ kind: 'new_referrer', text: 'New referrer: linkedin.com sent 463 people', open: { to: 'filter', dim: 'referrer', value: 'linkedin.com' } })
    expect(topLine(input({ insights: [money] }))).toEqual({ kind: 'top_revenue', text: 'Email earns $4.44 a person, 1.9× the average', open: { to: 'filter', dim: 'channel', value: 'Email' } })
  })

  it('goes funnel, conversion drop, source move, new referrer, top revenue', () => {
    const all = [money, fresh, move, drop]
    expect(topLine(input({ insights: all, funnel: funnel() }))?.kind).toBe('funnel')
    expect(topLine(input({ insights: all }))?.kind).toBe('conversion_drop')
    expect(topLine(input({ insights: [money, fresh, move] }))?.kind).toBe('source_move')
    expect(topLine(input({ insights: [money, fresh] }))?.kind).toBe('new_referrer')
    expect(topLine(input({ insights: [money] }))?.kind).toBe('top_revenue')
  })

  it('a funnel that clears nothing falls through to the insights', () => {
    expect(topLine(input({ insights: [move], funnel: funnel(1000, 190) }))?.kind).toBe('source_move')
  })

  it('says nothing when nothing was found', () => {
    expect(topLine(input({ insights: [] }))).toBeNull()
    expect(topLine(input({ insights: [], funnel: { now: [], before: [] } }))).toBeNull()
  })
})

describe('the top line, when it stays hidden', () => {
  const all = { insights: [drop, move], funnel: funnel() }

  it('while anything is still loading', () => {
    expect(topLine(input({ ...all, report: undefined }))).toBeNull()
    expect(topLine(input({ ...all, insights: undefined }))).toBeNull()
  })

  it('with no earlier period, or one too thin to measure against', () => {
    expect(topLine(input({ ...all, report: report(null) }))).toBeNull()
    expect(topLine(input({ ...all, report: report(19) }))).toBeNull()
    expect(topLine(input({ ...all, report: report(20) }))?.kind).toBe('funnel')
  })

  it('while a filter is on', () => {
    expect(topLine(input({ ...all, filtered: true }))).toBeNull()
  })
})
