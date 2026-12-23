// Explore as one page: four numbers, one chart, four cards with tabs. One report read feeds the numbers, the chart and the
// first three cards; a tapped row filters all of it, and the chip takes it off; nothing moves when a tab changes.
import { expect, test, type Page } from './fixtures'
import { API, HISTORY_DOMAIN, TOKEN } from '../playwright.config'
import { H, newSite, visit } from './audit-kit'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-one-page')
})

const URL = `${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=`

async function open(page: Page, width: number, query = '&x=overview') {
  await page.setViewportSize({ width, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(URL + query)
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
  await expect(page.locator('.xop-card .xop-sk')).toHaveCount(0)
  await expect(page.locator('.xop-chart .chwrap')).toBeVisible()
}

const card = (page: Page, id: string) => page.locator(`.xop-card[data-xone="${id}"]`)
const on = (page: Page, id: string) => card(page, id).locator('[role=tab][aria-selected=true]')

test('opens as one page with one report read: the numbers, the chart and four cards', async ({ page }) => {
  const reads: string[] = []
  page.on('request', (r) => {
    if (/\/report\?/.test(r.url()) && r.url().includes('deep=1')) reads.push(r.url())
  })
  await open(page, 1280)
  await expect(page.locator('[data-sum="people"]')).toBeVisible()
  // No payments and no signup goal here: those numbers are left out, not shown as zero.
  await expect(page.locator('[data-sum="money"], [data-sum="signups"]')).toHaveCount(0)
  await expect(page.locator('.xop-chart')).toBeVisible()
  await expect(on(page, 'sources')).toHaveText('Referrer')
  await expect(on(page, 'pages')).toHaveText('Pages')
  await expect(on(page, 'audience')).toHaveText('Country')
  await expect(on(page, 'goals')).toHaveText('Goals')
  await page.waitForTimeout(800)
  expect(reads).toHaveLength(1)
})

test('a tapped row filters the whole page and the chip takes it off', async ({ page }) => {
  await open(page, 1280)
  // The number rolls digit by digit: its text is read as one run of digits.
  const people = () => page.locator('[data-sum="people"] .sum-v').evaluate((e) => (e.textContent ?? '').replace(/\D/g, ''))
  const all = await people()
  const row = card(page, 'pages').locator('.xop-row[data-xv="/pricing"]')
  await row.click()
  await expect(page.locator('.xchip2')).toContainText('Page')
  await expect(page).toHaveURL(/xf=page/)
  await expect(row).toHaveClass(/sel/)
  await expect.poll(people).not.toBe(all)
  await page.locator('.xchip2 button').click()
  await expect(page.locator('.xchip2')).toHaveCount(0)
  await expect.poll(people).toBe(all)
})

test('an address picks the tab, and a chosen tab is remembered for the site', async ({ page }) => {
  await open(page, 1280, '&x=exits')
  await expect(on(page, 'pages')).toHaveText('Exit')
  await card(page, 'audience').getByRole('tab', { name: 'Device' }).click()
  await open(page, 1280)
  await expect(on(page, 'audience')).toHaveText('Device')
  await expect(on(page, 'pages')).toHaveText('Pages')
})

test('Keyword asks to connect Google where it is not, and a tab change moves nothing', async ({ page }) => {
  await open(page, 1280)
  const boxes = () => page.evaluate(() => [...document.querySelectorAll('.xop-top, .xop-card')].map((e) => e.getBoundingClientRect().height))
  const before = await boxes()
  await card(page, 'sources').getByRole('tab', { name: 'Keyword' }).click()
  await expect(card(page, 'sources').locator('.xop-empty')).toContainText('Search Console')
  await expect(card(page, 'sources').getByRole('button', { name: 'Connect' })).toBeVisible()
  expect(await boxes()).toEqual(before)
  for (const t of ['Channel', 'Campaign', 'Referrer']) {
    await card(page, 'sources').getByRole('tab', { name: t }).click()
    expect(await boxes()).toEqual(before)
  }
})

for (const width of [360, 390, 768, 1024, 1280, 1920]) {
  test(`at ${width} px nothing scrolls sideways`, async ({ page }) => {
    await open(page, width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    const cols = await page.evaluate(() => new Set([...document.querySelectorAll('.xop-card')].map((e) => Math.round(e.getBoundingClientRect().left))).size)
    expect(cols).toBe(width < 1024 ? 1 : 2)
  })
}

test('a long domain stays inside the page', async ({ page }) => {
  await open(page, 390)
  await page.evaluate(() => {
    const el = document.querySelector('.xop-row .mk-bar > span')
    if (el) el.textContent = 'a-very-long-subdomain.of-some-extremely-long-site-name.example.com/with/a/path/that/goes/on'
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})

test('a shared link reads the same page, with only what the report fills', async ({ page, browser }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  const site = await newSite(page, 'onepageshare')
  for (let i = 0; i < 4; i++) await visit(page.request, site, i % 2 ? '/pricing' : '/home')
  const made = await page.request.post(`${API}/api/v1/sites/${site.id}/shares`, { headers: H, data: { name: 'Team' } })
  const url = ((await made.json()) as { url: string }).url
  const reader = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const tab = await reader.newPage()
  await tab.goto(url)
  await expect(tab.locator('.xop-card').first()).toBeVisible({ timeout: 20_000 })
  // Google's searches are the site's own people's: not offered on a link.
  await expect(tab.getByRole('tab', { name: 'Keyword' })).toHaveCount(0)
  await expect(tab.getByRole('button', { name: /^Connect/ })).toHaveCount(0)
  await reader.close()
})

test('the chart is one clean line; what else it can show is ticked from one menu, off until then, and kept', async ({ page, request }) => {
  const sites = (await (await page.request.get(`${API}/api/v1/sites`, { headers: { Authorization: `Bearer ${TOKEN}` } })).json()) as { sites: { id: string; domain: string }[] }
  const id = sites.sites.find((x) => x.domain === HISTORY_DOMAIN)!.id
  await request.post(`${API}/api/v1/sites/${id}/annotations`, { headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, data: { day: new Date().toISOString().slice(0, 10), text: 'a launch note' } })
  await open(page, 1280)
  const plot = page.locator('.xop-plot')
  // Clean by default: the line, a grid and dates; no legend, bars, faces, band or lane of marks.
  await expect(plot.locator('#chart')).toBeVisible()
  await expect(page.locator('.chout, .chkey, .nbtn, .mp-chip, #chNote')).toHaveCount(0)
  await expect(plot).toHaveAttribute('data-layers', '')
  await expect(plot.locator('.chface, .chusual, .chbefore')).toHaveCount(0)
  // Nothing of payments here, so only what this site has: no Revenue, no Payments.
  // Its icon keeps its size whichever stylesheet loads first.
  expect((await page.getByRole('button', { name: 'Show on chart' }).locator('svg').boundingBox())?.width).toBe(16)
  await page.getByRole('button', { name: 'Show on chart' }).click()
  const menu = page.getByRole('menu', { name: 'Show on chart' })
  await expect(menu.getByRole('menuitemcheckbox', { name: 'Revenue' })).toHaveCount(0)
  await expect(menu.getByRole('menuitemcheckbox', { name: 'Payments' })).toHaveCount(0)
  const notes = menu.getByRole('menuitemcheckbox', { name: 'Notes and mentions' })
  await expect(notes).toHaveAttribute('aria-checked', 'false')
  await notes.click()
  // Ticking applies at once and the menu stays open.
  await expect(plot).toHaveAttribute('data-layers', 'notes')
  await expect(notes).toHaveAttribute('aria-checked', 'true')
  await expect(menu).toBeVisible()
  await open(page, 1280)
  await expect(page.locator('.xop-plot')).toHaveAttribute('data-layers', 'notes')
  await page.getByRole('button', { name: 'Show on chart' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'Notes and mentions' }).click()
  await expect(page.locator('.xop-plot')).toHaveAttribute('data-layers', '')
})

test('a shared link has no menu of chart layers', async ({ page, browser }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  const site = await newSite(page, 'onepagelayers')
  for (let i = 0; i < 4; i++) await visit(page.request, site, '/home')
  const made = await page.request.post(`${API}/api/v1/sites/${site.id}/shares`, { headers: H, data: { name: 'Team' } })
  const reader = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const tab = await reader.newPage()
  await tab.goto(((await made.json()) as { url: string }).url)
  await expect(tab.locator('.xop-plot #chart')).toBeVisible({ timeout: 20_000 })
  await expect(tab.getByRole('menuitemcheckbox', { name: /Revenue|Payments/ })).toHaveCount(0)
  await reader.close()
})

test('the Explore button opens the one page, and New note in search opens its dialog there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${URL.split('?')[0]}?view=live`)
  await page.locator('#views').getByText('Explore', { exact: true }).click()
  await expect(page).toHaveURL(/view=briefing/)
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
  await page.keyboard.press('ControlOrMeta+k')
  await page.locator('.pal input').fill('note on the chart')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Add a note' })).toBeVisible()
})

test('the old What changed address opens the one page, and the address says so', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${URL}&x=changed`)
  await expect(page.locator('.xop')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.xop-card')).toHaveCount(4)
  await expect(page).toHaveURL(/[?&]x=overview/)
  await expect(page).not.toHaveURL(/x=changed/)
})

test('a site with two numbers shows them at the size they have among four', async ({ page }) => {
  const share = () => page.locator('.xop-top .sumrow').evaluate((row) => row.firstElementChild!.getBoundingClientRect().width / row.getBoundingClientRect().width)
  await open(page, 1280)
  expect(await share()).toBeGreaterThan(0.23)
  expect(await share()).toBeLessThan(0.26)
  await open(page, 390)
  expect(await share()).toBeGreaterThan(0.45)
})
