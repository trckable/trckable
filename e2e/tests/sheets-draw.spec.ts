// Every Explore sheet (?x=<tab>) opens without the error boundary, today and on the other short ranges, with money
// and without, on a desktop and a phone. The tabs come from the dashboard's own list, so a new one is swept too.
import { expect, test, type Page } from './fixtures'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { API, HISTORY_DOMAIN } from '../playwright.config'
import { session, withoutPayments } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the sheets')

const MONEY = { currency: 'USD', exponent: 2, revenue: 12_300, refunds: 0, payments: 3, customers: 3, paying_visitors: 3, conversion: 0.5, revenue_per_visitor: 4100, new_revenue: 12_300, renewal_revenue: 0, unattributed: 0, unconverted: 0 }
const SALES = { pages: [{ value: '/pricing', visitors: 0, customers: 2, revenue: 9_000 }, { value: '/', visitors: 0, revenue: 3_300 }], currency: 'USD', exponent: 2 }

// Every tab the dashboard lists (the EVERY table of v2/explore/sections.ts).
const SECTIONS = readFileSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../../dashboard/src/v2/explore/sections.ts'), 'utf8')
const TABS = [...(/const EVERY[^=]*=\s*\{([\s\S]*?)\n\}/.exec(SECTIONS)?.[1] ?? '').matchAll(/'([a-z]+)'/g)].map((m) => m[1])
const PERIODS = ['today', 'yesterday', '7d']
// The tables the page itself holds (the chart, and a tab of each of the four cards): the rest open in the details window (Networks, Mentions and Answers only where the site has them).
const ON_PAGE = ['overview', 'changed', 'channel', 'sources', 'utm', 'pages', 'entries', 'exits', 'countries', 'cities', 'devices', 'browsers', 'goals', 'funnels', 'earners', 'customers', 'networks', 'mentions', 'answers']

async function withPayments(page: Page) {
  await page.route(/\/api\/v1\/sites\/[^/]+\/modules$/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    for (const m of body.modules) if (m.id === 'revenue') m.enabled = true
    await route.fulfill({ response: res, json: body })
  })
  await page.route(/\/api\/v1\/sites\/[^/]+\/report\?/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    for (const r of [body.current, body.previous]) if (r) r.money = MONEY
    await route.fulfill({ response: res, json: body })
  })
  await page.route(/\/api\/v1\/sites\/[^/]+\/report\/pages-sell/, (route) => route.fulfill({ json: SALES }))
}

test('the list of tabs was read', () => {
  expect(TABS).toEqual(expect.arrayContaining(['overview', 'sells', 'earners', 'payments', 'customers', 'sales', 'pages']))
})

// One small test per sheet and range; the page's own #xp.on is the ready signal.
const CASES = [
  ...TABS.flatMap((tab) => PERIODS.map((period) => ({ tab, period, money: true, width: 1440 }))),
  ...TABS.map((tab) => ({ tab, period: 'today', money: false, width: 1440 })),
  ...TABS.map((tab) => ({ tab, period: 'today', money: true, width: 390 })),
]

for (const { tab, period, money, width } of CASES) {
  test(`sheet ${tab} ${period} ${money ? 'with' : 'without'} payments at ${width}px`, async ({ page }) => {
    test.setTimeout(30_000)
    await page.setViewportSize({ width, height: 900 })
    await page.context().addCookies([{ name: 'trckable_session', value: await session('sheets-draw'), url: API }])
    if (money) await withPayments(page)
    else await withoutPayments(page)
    const thrown: string[] = []
    page.on('pageerror', (e) => thrown.push(e.message))
    await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=${period}&x=${tab}`)
    await expect(page.locator('#xp.on')).toBeVisible({ timeout: 15_000 })
    // A card's table is a tab of the page; every other table is the details window's: it is drawn once its rows are in.
    // (What changed is the Briefing's own content: no cards. A site with nothing yet today says so instead of drawing them.)
    const waiting = page.getByText('Waiting for the first visit')
    if (tab !== 'changed') await expect(page.locator('.xop-card').first().or(waiting).first()).toBeVisible({ timeout: 15_000 })
    if (!ON_PAGE.includes(tab)) await expect(page.locator('.modal.xdw').or(waiting).first()).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('.xop-card .xop-sk, .xdw .xop-sk, .xdw .xloading, .xdw .mk-loading')).toHaveCount(0, { timeout: 15_000 })
    await expect(page.getByText(/Couldn.t draw this/), thrown.join(' | ')).toHaveCount(0)
    expect(thrown).toEqual([])
  })
}
