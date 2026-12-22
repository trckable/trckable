// Explore as the page itself: Escape and the palette leave it be, a filter from a tapped row, every old address, the AI view, and Explore and Live in step.
// Chromium only (it runs against the site with a few days behind it).
import { expect, test, type Page } from './fixtures'
import { execFileSync } from 'node:child_process'
import { existsSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { API, HISTORY_DOMAIN } from '../playwright.config'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the panel')

const BIN = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../server/bin/trckabled')
const PASSWORD = 'explore e2e password 1'

// One session for every test of the file, made by whichever worker gets there first (signing in is rate limited).
async function session(): Promise<string> {
  const file = join(process.env.TRCKABLE_DATA_DIR!, 'explore-session')
  try {
    openSync(file + '.lock', 'wx')
  } catch {
    for (let i = 0; i < 300 && !existsSync(file); i++) await new Promise((r) => setTimeout(r, 100))
    return readFileSync(file, 'utf8')
  }
  const email = `explore-${Date.now()}@example.com`
  for (let i = 0; ; i++) {
    try {
      execFileSync(BIN, ['admin', 'add-user', email, '--role', 'owner'], { input: PASSWORD + '\n', env: process.env, stdio: ['pipe', 'ignore', 'ignore'] })
      break
    } catch (e) {
      if (i >= 4) throw e
      await new Promise((r) => setTimeout(r, 300))
    }
  }
  const res = await fetch(API + '/api/v1/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })
  const value = /trckable_session=([^;]+)/.exec(res.headers.get('set-cookie') ?? '')?.[1]
  if (!res.ok || !value) throw new Error(`sign in: ${res.status}`)
  writeFileSync(file, value)
  return value
}

let cookie = ''
test.beforeAll(async () => {
  cookie = await session()
})

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  // An empty v is the address with no view: the suite would otherwise send it to Explore, which opens the panel.
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=&x=overview`)
  await expect(page.locator('#xp.on')).toBeVisible()
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
  await expect(page.locator('.xop-card .xop-sk')).toHaveCount(0)
}

const panel = (page: Page) => page.locator('#xp.on')
const card = (page: Page, id: string) => page.locator(`.xop-card[data-xone="${id}"]`)
const win = (page: Page) => page.locator('.modal.xdw')

test('Explore is the page itself, and Escape does not take it away', async ({ page }) => {
  await open(page, 1440)
  await expect(page.locator('#xp.xpage .xop-card')).toHaveCount(4)
  await expect(page.locator('#xpSub')).toContainText(HISTORY_DOMAIN)
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeVisible()
})

test('⌘K opens the palette over the page, and Escape shuts only the palette', async ({ page }) => {
  await open(page, 1440)
  await page.keyboard.press('Control+k')
  await expect(page.locator('.palbox[role="dialog"] input')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.palbox')).toHaveCount(0)
  await expect(panel(page)).toBeVisible()
})

test('a tapped row filters, and the chip takes it off', async ({ page }) => {
  await open(page, 1440)
  const rows = card(page, 'pages').locator('.xop-row')
  await expect(rows.first()).toBeVisible()
  await rows.first().click()
  await expect(page.locator('#xp .xchip2')).toContainText('Page:')
  await expect(page).toHaveURL(/xf=page/)
  await page.locator('#xp .xchip2 button').click()
  await expect(page.locator('#xp .xchip2')).toHaveCount(0)
  // No filter menu: a row is how a filter goes on.
  await expect(page.locator('[data-xm=\"filt\"]')).toHaveCount(0)
  await expect(panel(page)).toBeVisible()
})

test('the search box opens a table the page does not show, in its window', async ({ page }) => {
  await open(page, 1440)
  await page.keyboard.press('Control+k')
  await page.locator('.palbox input').fill('Links')
  await page.keyboard.press('Enter')
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/x=outbound/)
})

// Nothing of the old Data page is without a home: each of its tables is a tab of a card or a table in the details window,
// and its old address opens it without an error.
const HOMES: Record<string, string[]> = {
  card: ['sources', 'pages', 'exits', 'entries', 'countries', 'cities', 'devices', 'browsers', 'utm', 'goals', 'funnels', 'earners'],
  window: ['overtime', 'hours', 'highlights', 'reading', 'paths', 'groups', 'speed', 'regions', 'languages', 'timezones', 'bversion', 'screens', 'people', 'sales', 'payments', 'retention', 'vsale', 'toconvert', 'flow', 'sells', 'revmap', 'outbound'],
}

for (const [where, tabs] of Object.entries(HOMES)) {
  for (const t of tabs) {
    test(`the old address of ${t} opens ${where === 'card' ? 'its tab on a card' : 'its window'}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
      await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=&x=${t}`)
      await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
      if (where === 'window') await expect(win(page)).toBeVisible({ timeout: 20_000 })
      else await expect(win(page)).toHaveCount(0)
      await expect(page.locator('#xp')).not.toContainText('We could not load this')
    })
  }
}

test('an old address with fs= opens the funnel it names', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=&x=funnels&fs=page:/&fs=page:/pricing`)
  await expect(card(page, 'goals').locator('[role=tab][aria-selected=true]')).toHaveText('Funnel', { timeout: 30_000 })
  await expect(page.locator('#xp')).not.toContainText('We could not load this')
})

test('an old address with filters opens Explore with the chip on', async ({ page }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=&f=country%3AUS`)
  await expect(page.locator('#xp.on .xchip2')).toHaveCount(1)
  await expect(page).toHaveURL(/xf=country/)
})

// The AI view: the rows are what the server names as assistants (the answer is held here, so no site has to carry AI visits), the header is what
// they add up to and the bars are drawn in proportion; with none, the empty state.
const aiAnswer = (assistants: { name: string; visitors: number; referrer?: string }[]) => ({
  visitors: assistants.reduce((n, a) => n + a.visitors, 0),
  assistants,
  referrers: [],
  crawled: 0,
  humans: 0,
  per_visitor: 0,
  companies: [],
  bots: [],
  pages: [],
  google: false,
})

test('the AI view lists the assistants and draws bars in proportion', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  const answer = aiAnswer([{ name: 'ChatGPT', visitors: 14, referrer: 'chatgpt.com' }, { name: 'Claude', visitors: 2 }, { name: 'Perplexity', visitors: 1 }])
  await page.route('**/report/ai-search**', (r) => r.fulfill({ json: answer }))
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&f=channel:AI&x=ai`)
  const rows = win(page).locator('.xt .xrw')
  await expect(rows).toHaveText([/ChatGPT\s*14/, /Claude\s*2/, /Perplexity\s*1/])
  const widths = await rows.locator('.mk-bar i').evaluateAll((els) => els.map((e) => (e as HTMLElement).getBoundingClientRect().width))
  expect(widths[0]).toBeGreaterThan(widths[1] * 5)
  expect(widths[1]).toBeGreaterThan(widths[2])
})

test('the AI view with no AI visits says so', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.route('**/report/ai-search**', (r) => r.fulfill({ json: aiAnswer([]) }))
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&f=channel:AI&x=ai`)
  await expect(win(page)).toContainText(/None in this period/)
})

// Explore and Live stay in step: what Live opens is what Explore shows, Back returns to Live, and Explore's own place is kept otherwise.
test('a click on Live opens that table of Explore, and Back returns to Live', async ({ page }) => {
  await open(page, 1440)
  await card(page, 'pages').locator('.xop-row').first().click()
  await expect(page).toHaveURL(/xf=page/)
  await page.keyboard.press('l')
  await expect(page).toHaveURL(/view=live/)
  await expect(page.getByRole('region', { name: 'Live', exact: true })).toBeVisible()
  await page.keyboard.press('b')
  await expect(page).toHaveURL(/xf=page/)
  await expect(page.locator('#xp .xchip2')).toHaveCount(1)
  await page.keyboard.press('l')
  await expect(page.getByRole('region', { name: 'Live', exact: true })).toBeVisible()
  await page.evaluate(() => { const u = new URL(location.href); u.searchParams.set('x', 'speed'); history.pushState(null, '', u); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/x=speed/)
  await expect(page.locator('#xp .xchip2')).toHaveCount(0)
  await page.goBack()
  await expect(page).toHaveURL(/view=live/)
  await expect(page).not.toHaveURL(/x=speed/)
})

test('a source on Live opens its Overview, and Back returns to Live', async ({ page }) => {
  await page.route('**/api/v1/sites/*/now*', async (route) => {
    const res = await route.fetch()
    await route.fulfill({ response: res, json: { ...(await res.json()), sources: [{ channel: 'Direct', visitors: 5 }] } })
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=live`)
  await page.locator('.lsn-go').first().click()
  await expect(page.locator('#xp .xchip2')).toContainText('Direct')
  await expect(page).toHaveURL(/x=overview/)
  await expect(page).not.toHaveURL(/x=changed/)
  await page.goBack()
  await expect(page).toHaveURL(/view=live/)
  await expect(page).not.toHaveURL(/x=overview/)
})
