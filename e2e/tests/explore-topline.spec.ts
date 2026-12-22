// The top line over Explore's numbers: one plain sentence about the change most worth knowing, one action that opens
// the place that shows it, and nothing at all when nothing is worth saying. The server's answers are faked here (the
// rules and their floors have their own tests); what is checked is what the page does with them.
import { expect, test, type Page, type Route } from './fixtures'
import { API } from '../playwright.config'
import { H, newSite, visit } from './audit-kit'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-topline')
})

// A site with two weeks behind it, so the period before has people to be told against.
const STEADY = `${API}/steady.example?view=briefing&period=7d&v=`
const move = { kind: 'source_move', dim: 'channel', value: 'Search', now: 900, was: 600, change: 0.5 }
const fresh = { kind: 'new_referrer', dim: 'referrer', value: 'linkedin.com', now: 463 }
const answer = (insights: object[]) => (route: Route) => route.fulfill({ json: { insights, approximate: false } })

async function open(page: Page, width: number, insights: object[], query = '&x=overview', url = STEADY) {
  await page.setViewportSize({ width, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.route('**/insights**', answer(insights))
  await page.goto(url + query)
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
  await expect(page.locator('.xop-chart .chwrap')).toBeVisible()
}

test('says the one change and its action filters the page by what it names', async ({ page }) => {
  await open(page, 1280, [move, fresh])
  const line = page.locator('.xtl')
  await expect(line).toHaveAttribute('data-xtl', 'source_move')
  // Source move comes before a new referrer; the words are Highlights' own.
  await expect(line).toContainText('Search')
  await expect(line.locator('.xtl-t')).not.toContainText('linkedin')
  await line.getByRole('button', { name: 'See' }).click()
  await expect(page.locator('.xchip2')).toContainText('Search')
  await expect(page).toHaveURL(/xf=channel/)
  // A filter on: the line is gone (the server's lines are about the whole site).
  await expect(page.locator('.xtl')).toHaveCount(0)
})

test('is one line on a desktop and keeps its room when nothing is worth saying', async ({ page }) => {
  await open(page, 1280, [])
  await expect(page.locator('.xtl')).toHaveAttribute('data-xtl', 'none')
  await expect(page.locator('.xtl button, .xtl-t')).toHaveCount(0)
})

test('the numbers do not move when the line arrives', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  let release: () => void = () => undefined
  const held = new Promise<void>((r) => (release = r))
  await page.route('**/insights**', async (route) => {
    await held
    await answer([move])(route)
  })
  await page.goto(STEADY + '&x=overview')
  await expect(page.locator('[data-sum="people"]')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.xtl')).toHaveAttribute('data-xtl', 'none')
  const top = () => page.locator('[data-sum="people"]').evaluate((e) => e.getBoundingClientRect().top)
  const before = await top()
  release()
  await expect(page.locator('.xtl')).toHaveAttribute('data-xtl', 'source_move')
  expect(await top()).toBe(before)
})

test('a long name ends in an ellipsis and the page does not widen', async ({ page }) => {
  const long = { ...fresh, value: 'a-very-long-referrer-name-that-goes-on-and-on.some-long-hosting-company-example.com' }
  for (const width of [1280, 390]) {
    await open(page, width, [long])
    await expect(page.locator('.xtl')).toHaveAttribute('data-xtl', 'new_referrer')
    const t = page.locator('.xtl-t')
    // On a phone the name does not fit its two lines and is cut; on a desktop it stays one line.
    if (width === 390) expect(await t.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true)
    else expect(await t.evaluate((e) => e.getBoundingClientRect().height)).toBeLessThanOrEqual(22)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    await page.unroute('**/insights**')
  }
})

test('a funnel step that lost people is said first, and its action opens the funnel window', async ({ page }) => {
  const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
  const from = day(11)
  await page.route('**/report/funnel**', (route) => {
    const now = new URL(route.request().url()).searchParams.get('from') === from
    const reached = (n: number, signed: number) => ({ steps: [{ kind: 'page', value: '/pricing', label: 'Pricing', visitors: n, rate: 1, of_total: 1, median_s: 0, dropped: 0 }, { kind: 'page', value: '/', visitors: signed, rate: 0, of_total: 0, median_s: 0, dropped: 0 }] })
    return route.fulfill({ json: now ? reached(1000, 84) : reached(1000, 190) })
  })
  await open(page, 1280, [move], `&from=${from}&to=${day(5)}&compare=previous&x=overview`)
  const line = page.locator('.xtl')
  await expect(line).toHaveAttribute('data-xtl', 'funnel')
  await expect(line.locator('.xtl-t')).toHaveText('Fewer people go on from Pricing: 8.4%, it was 19%')
  await line.getByRole('button', { name: 'See' }).click()
  await expect(page).toHaveURL(/xw=1/)
  await expect(page).toHaveURL(/x=funnels/)
})

test('a comparison other than the period before says nothing, and asks nothing', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (r) => {
    if (/\/insights|\/report\/funnel/.test(r.url())) asked.push(r.url())
  })
  await open(page, 1280, [move], '&compare=none&x=overview')
  await page.waitForTimeout(600)
  await expect(page.locator('.xtl')).toHaveCount(0)
  expect(asked).toHaveLength(0)
})

test('a shared link says nothing and asks for nothing the link has no part in', async ({ page, browser }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  const site = await newSite(page, 'toplineshare')
  for (let i = 0; i < 4; i++) await visit(page.request, site, i % 2 ? '/pricing' : '/home')
  const made = await page.request.post(`${API}/api/v1/sites/${site.id}/shares`, { headers: H, data: { name: 'Team' } })
  const reader = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const tab = await reader.newPage()
  const asked: string[] = []
  tab.on('request', (r) => {
    if (/\/insights|\/report\/funnel/.test(r.url())) asked.push(r.url())
  })
  await tab.route('**/insights**', answer([move]))
  await tab.goto(((await made.json()) as { url: string }).url)
  await expect(tab.locator('.xop-card').first()).toBeVisible({ timeout: 20_000 })
  await tab.waitForTimeout(600)
  await expect(tab.locator('.xtl')).toHaveCount(0)
  expect(asked).toHaveLength(0)
  await reader.close()
})
