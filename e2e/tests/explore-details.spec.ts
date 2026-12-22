// Every other table is one tap away: a card's Details and More open one window over the page, and the old addresses
// still land where they did (a card's table selects its tab, a table under More opens the window). Back and Esc close it.
import { expect, test, type Page } from './fixtures'
import { API, HISTORY_DOMAIN, TRUTH_DOMAIN } from '../playwright.config'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-details')
})

const URL = `${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=`

async function open(page: Page, width: number, query = '&x=overview') {
  await page.setViewportSize({ width, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(URL + query)
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
}

const card = (page: Page, id: string) => page.locator(`.xop-card[data-xone="${id}"]`)
const win = (page: Page) => page.locator('.modal.xdw')

test('an old address of a table under More opens the window over the page', async ({ page }) => {
  await open(page, 1280, '&x=outbound')
  await expect(win(page)).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.xop-card')).toHaveCount(4)
  await page.keyboard.press('Escape')
  await expect(win(page)).toHaveCount(0)
  await expect(page).not.toHaveURL(/x=outbound/)
})

test("an old address of a card's table selects its tab and opens no window", async ({ page }) => {
  await open(page, 1280, '&x=entries')
  await expect(card(page, 'pages').locator('[role=tab][aria-selected=true]')).toHaveText('Entry')
  await expect(win(page)).toHaveCount(0)
  await open(page, 1280, '&x=search')
  await expect(card(page, 'sources').locator('[role=tab][aria-selected=true]')).toHaveText('Keyword')
  await expect(win(page)).toHaveCount(0)
})

test('Details opens the open table in full; Back and Esc close it', async ({ page }) => {
  await open(page, 1280)
  const details = card(page, 'pages').locator('[data-xdetails-open]')
  await details.click()
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/x=pages&xw=1/)
  // A plain list: the table's own name over the period, a search, the rows, and no tiles, chart or second title.
  await expect(win(page).locator('.modal-title')).toHaveText('Pages')
  await expect(win(page).locator('.xdw-q input')).toBeVisible()
  await expect(win(page).locator('.xdw-rows .xop-row').first()).toBeVisible()
  await expect(win(page).locator('.xkw, .sumrow, .xcp-h, .xcp')).toHaveCount(0)
  await page.goBack()
  await expect(win(page)).toHaveCount(0)
  await expect(page).not.toHaveURL(/xw=1/)
  await details.click()
  await expect(win(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(win(page)).toHaveCount(0)
  await expect(page).not.toHaveURL(/xw=1/)
})

test('More lists the card\'s other tables and opens one in the window', async ({ page }) => {
  await open(page, 1280)
  await card(page, 'sources').getByRole('button', { name: /^More/ }).click()
  await page.getByRole('menuitem', { name: 'Links' }).click()
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/x=outbound/)
  await page.keyboard.press('Escape')
  await expect(win(page)).toHaveCount(0)
})

test('the window says the page\'s filters apply, and a row tap filters the page and closes it', async ({ page }) => {
  await open(page, 1280, '&x=overview')
  await card(page, 'pages').locator('.xop-row[data-xv="/pricing"]').click()
  await expect(page.locator('.xchip2')).toContainText('Page')
  await card(page, 'pages').locator('[data-xdetails-open]').click()
  await expect(win(page)).toBeVisible()
  await expect(win(page).locator('[data-xdetails-filters]')).toContainText('/pricing')
  // The row of the filter that is on: a tap takes it off, and the page shows no chip.
  await win(page).locator('.xop-row[data-xv="/pricing"]').click()
  await expect(win(page)).toHaveCount(0)
  await expect(page.locator('.xchip2')).toHaveCount(0)
})

test('on a phone it is a full sheet that scrolls inside', async ({ page }) => {
  await open(page, 390)
  await card(page, 'pages').locator('[data-xdetails-open]').click()
  const box = await win(page).boundingBox()
  expect(box?.width).toBe(390)
  expect(Math.round(box?.height ?? 0)).toBe(900)
  await expect(win(page).locator('.xdw-extra')).toBeHidden()
  await expect(win(page).locator('.xdw-q input')).not.toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})

test("Country's window opens with the world map on top; a country with people filters the page and closes it", async ({ page }) => {
  // The site whose visits were placed: Germany, the United States and the United Kingdom.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=countries&xw=1`)
  await expect(win(page)).toBeVisible({ timeout: 20_000 })
  const map = win(page).locator('.xmap')
  await expect(map).toBeVisible({ timeout: 20_000 })
  // Searching is looking for a row: the map steps aside.
  await win(page).locator('.xdw-q input').fill('a')
  await expect(map).toHaveCount(0)
  await win(page).locator('.xdw-q input').fill('')
  await expect(map).toBeVisible()
  // A country with people is the one lit in the scale.
  await expect(map.locator('path.has')).toHaveCount(3)
  await map.locator('path.has').first().dispatchEvent('click')
  await expect(win(page)).toHaveCount(0)
  await expect(page.locator('#xp .xchip2')).toContainText('Country:')
})
