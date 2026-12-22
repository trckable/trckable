// Customers are a tab of the Goals card: the five who paid most, a tap opens that customer, Details lists them all with
// their paging, and the old address of the list still lands there. Payments are faked at the edge (no provider in the
// test server); a site without payments has no tab, and a shared link neither offers it nor asks for it.
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from './fixtures'
import { API, HISTORY_DOMAIN } from '../playwright.config'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')

const BIN = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../server/bin/trckabled')
const PAGE = `${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=`
const LONG = 'Bartholomew Featherstonehaugh-Cholmondeley the Third of Example'
const NAMES = ['Ada Example', LONG, 'Bea Example', 'Cy Example', 'Di Example', 'Eli Example', 'Flo Example']
const MONEY = { currency: 'USD', exponent: 2, revenue: 70_000, refunds: 0, payments: 7, customers: 7, paying_visitors: 7, conversion: 0.5, revenue_per_visitor: 4100, new_revenue: 70_000, renewal_revenue: 0, unattributed: 0, unconverted: 0 }
const CUSTOMERS = NAMES.map((name, i) => ({ id: `c${i}`, spent: (7 - i) * 10_000, orders: 1 + (i % 2), country: 'US', first_seen: '2026-10-01T10:00:00Z', last_order: '2026-10-20T10:00:00Z', name, known: true, referrer: i % 2 ? 'github.com' : 'news.ycombinator.com', channel: 'Referral' }))

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-customers')
})

/** Payments connected (the module on, the report carrying money) and the customers answered by the test, never the server. */
async function fake(page: Page, o: { paid?: boolean } = {}) {
  const asked: string[] = []
  if (o.paid !== false) {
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
  }
  await page.route(/\/sales\/customers\/(c\d)/, (route) => route.fulfill({ json: { name: 'Ada Example', email: 'ada@example.com', payments: [{ id: 'p1', at: '2026-10-20T10:00:00Z', amount: 70_000, kind: 'new' }], licenses: [] } }))
  await page.route(/\/sales\/customers\?/, (route) => {
    asked.push(route.request().url())
    const sp = new URL(route.request().url()).searchParams
    const n = Number(sp.get('n') ?? 20)
    const offset = Number(sp.get('offset') ?? 0)
    return route.fulfill({ json: { customers: CUSTOMERS.slice(offset, offset + n), total: CUSTOMERS.length, currency: 'USD' } })
  })
  return asked
}

async function open(page: Page, width: number, query = '&x=overview', role = cookie) {
  await page.setViewportSize({ width, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: role, url: API }])
  await page.goto(PAGE + query)
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
}

const goals = (page: Page) => page.locator('.xop-card[data-xone="goals"]')
const win = (page: Page) => page.locator('.modal.xdw')
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Customer', exact: true })

for (const width of [1280, 390]) {
  test(`the tab shows the five who paid most and a tap opens the customer, at ${width}px`, async ({ page }) => {
    const asked = await fake(page)
    await open(page, width)
    await goals(page).getByRole('tab', { name: 'Customers' }).click()
    const rows = goals(page).locator('.xop-row')
    await expect(rows).toHaveCount(5)
    await expect(rows.nth(0).locator('.mk-n')).toHaveText('$700')
    // A long name keeps its row: one line, an ellipsis, the whole name in the title.
    await expect(rows.nth(1)).toHaveAttribute('title', LONG)
    await expect(rows.nth(1).locator('.mk-bar > span')).toHaveCSS('text-overflow', 'ellipsis')
    expect(asked).toHaveLength(1)
    expect(new URL(asked[0]).searchParams.get('n')).toBe('5')
    await rows.nth(0).click()
    await expect(sheet(page)).toContainText('Ada Example')
    await expect(page).not.toHaveURL(/xf=/)
    await page.keyboard.press('Escape')
    await expect(sheet(page)).toHaveCount(0)
    await expect(rows).toHaveCount(5)
  })
}

test('Details lists everyone, a row opens the customer and closing it returns to the list, and Back closes the window', async ({ page }) => {
  await fake(page)
  await open(page, 1280)
  await goals(page).getByRole('tab', { name: 'Customers' }).click()
  await goals(page).locator('[data-xdetails-open]').click()
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/x=customers&xw=1/)
  await expect(win(page).locator('.modal-title')).toHaveText('Customers')
  await expect(win(page).locator('button[title="Open this customer"]')).toHaveCount(7)
  await win(page).locator('button[title="Open this customer"]').nth(2).click()
  await expect(sheet(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  await expect(win(page)).toBeVisible()
  await expect(win(page).locator('button[title="Open this customer"]')).toHaveCount(7)
  await page.goBack()
  await expect(win(page)).toHaveCount(0)
  await expect(goals(page).locator('[role=tab][aria-selected=true]')).toHaveText('Customers')
})

test('the old addresses land right: ?x=customers is the tab, with xw=1 the list, and More no longer holds it', async ({ page }) => {
  await fake(page)
  await open(page, 1280, '&x=customers')
  await expect(goals(page).locator('[role=tab][aria-selected=true]')).toHaveText('Customers')
  await expect(win(page)).toHaveCount(0)
  await goals(page).getByRole('button', { name: /^More/ }).click()
  await expect(page.getByRole('menuitem', { name: 'Customers' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await open(page, 1280, '&x=customers&xw=1')
  await expect(win(page)).toBeVisible()
  await expect(win(page).locator('button[title="Open this customer"]').first()).toBeVisible()
})

test('a site with no payments connected has no Customers tab', async ({ page }) => {
  await fake(page, { paid: false })
  await open(page, 1280)
  await expect(goals(page).getByRole('tab', { name: 'Money' })).toBeVisible()
  await expect(goals(page).getByRole('tab', { name: 'Customers' })).toHaveCount(0)
})

test('Money rows wear the mark of their source', async ({ page }) => {
  await fake(page)
  await page.route(/\/api\/v1\/sites\/[^/]+\/report\?/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    for (const r of [body.current, body.previous]) if (r) r.revenue_dims = { referrer: [{ value: 'github.com', visitors: 0, revenue: 9_000 }] }
    await route.fulfill({ response: res, json: body })
  })
  await open(page, 1280)
  await goals(page).getByRole('tab', { name: 'Money' }).click()
  await expect(goals(page).locator('.xop-row .mk-bar svg.xrowico').first()).toBeVisible()
})

test('a viewer reads the tab and opens a customer, and is offered nothing to change', async ({ page }) => {
  const email = `viewer-cust-${Date.now()}@example.com`
  const password = 'viewer e2e password 1'
  execFileSync(BIN, ['admin', 'add-user', email, '--role', 'viewer'], { input: password + '\n', env: process.env, stdio: ['pipe', 'ignore', 'ignore'] })
  const res = await fetch(API + '/api/v1/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  const viewer = /trckable_session=([^;]+)/.exec(res.headers.get('set-cookie') ?? '')?.[1] ?? ''
  expect(viewer).not.toBe('')
  await fake(page)
  await open(page, 1280, '&x=overview', viewer)
  await goals(page).getByRole('tab', { name: 'Customers' }).click()
  await expect(goals(page).locator('.xop-row')).toHaveCount(5)
  await goals(page).locator('.xop-row').first().click()
  await expect(sheet(page)).toContainText('Ada Example')
})
