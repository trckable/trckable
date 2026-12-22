// A point of the chart opens a window of that moment: how many people, where they came from, which countries, pages and
// devices, for exactly that hour or day. One read per open and per step (none on hover), the total is the point's, the
// address holds it, and a shared link offers none of it.
import { expect, test, type Page } from './fixtures'
import { API, HISTORY_DOMAIN } from '../playwright.config'
import { H, newSite, visit } from './audit-kit'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-moment')
})

const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
const DAYS = `${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&bucket=day&x=overview`
const HOURS = () => `${API}/${HISTORY_DOMAIN}?view=briefing&period=custom&from=${yesterday()}&to=${yesterday()}&compare=none&x=overview`

async function open(page: Page, url: string, width = 1280) {
  await page.setViewportSize({ width, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(url)
  await expect(page.locator('.xop-chart svg#chart')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.xop-card .xop-sk')).toHaveCount(0)
}

const win = (page: Page) => page.locator('.modal.xdw')
const card = (page: Page) => page.locator('.xmo-card')
const reads = (page: Page) => {
  const list: string[] = []
  page.on('request', (r) => /\/report\?/.test(r.url()) && list.push(r.url()))
  return list
}
const peopleOf = (text: string | null) => Number((text ?? '').match(/([\d,]+) people/)?.[1].replace(/,/g, ''))

/** The people of the window's own report: everybody came from one place, so the sources add up to the point's people. */
const sourcesOf = async (page: Page) => (await win(page).locator('[data-xmo="sources"] .mk-n').allTextContents()).reduce((sum, n) => sum + Number(n.replace(/,/g, '')), 0)

/** Moves the mouse along the plot until the hover card reads a point with people in it; returns where, and what it said. */
async function hoverBusy(page: Page) {
  const box = (await page.locator('svg#chart').boundingBox())!
  for (let f = 0.97; f > 0.05; f -= 0.03) {
    const at = { x: box.x + box.width * f, y: box.y + box.height * 0.5 }
    await page.mouse.move(at.x, at.y)
    const text = (await card(page).first().textContent({ timeout: 500 }).catch(() => null)) ?? ''
    if (peopleOf(text) === 0 || !text) continue
    // The card may still wait for the pointer on the point before: what it says once it has settled is what counts.
    await page.waitForTimeout(500)
    const said = (await card(page).first().textContent()) ?? ''
    if (peopleOf(said) > 0) return { ...at, text: said }
  }
  throw new Error('no point with people')
}

test('the hover card waits for the mouse: it can be reached slowly, stays while the mouse is on it, and a click on it opens the point', async ({ page }) => {
  await open(page, DAYS)
  const at = await hoverBusy(page)
  const box = (await card(page).boundingBox())!
  const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  // A hand's pace: small steps, half a second in all.
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(at.x + ((to.x - at.x) * i) / 12, at.y + ((to.y - at.y) * i) / 12)
    await page.waitForTimeout(25)
  }
  await page.waitForTimeout(1_500)
  await expect(card(page)).toHaveText(at.text)
  await page.mouse.down()
  await page.mouse.up()
  await expect(win(page)).toBeVisible()
  await expect(win(page).locator('[data-sum="people"]')).toContainText(peopleOf(at.text).toLocaleString('en-US'))
  await page.keyboard.press('Escape')
  await expect(win(page)).toHaveCount(0)
  // Away from the chart and the card, it goes.
  await page.mouse.move(5, 5)
  await expect(card(page)).toHaveCount(0)
})

test('a click on a day opens its window with the same people, four lists, one read; Esc closes it and Back works', async ({ page }) => {
  await open(page, DAYS)
  const list = reads(page)
  const at = await hoverBusy(page)
  expect(list).toHaveLength(0) // hovering asks for nothing
  await page.mouse.click(at.x, at.y)
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/xm=\d{4}-\d{2}-\d{2}(&|$)/)
  await expect(win(page).locator('[data-xmo]')).toHaveCount(4)
  await expect(win(page).locator('.xmo-sk')).toHaveCount(0)
  expect(list).toHaveLength(1)
  // The window's people is the point's.
  await expect(win(page).locator('[data-sum="people"]')).toContainText(peopleOf(at.text).toLocaleString('en-US'))
  await expect.poll(() => sourcesOf(page)).toBe(peopleOf(at.text))
  await expect(win(page).locator('.modal-title')).toHaveText(/^\d{1,2} [A-Z][a-z]{2}$/)
  await expect(win(page).getByRole('button', { name: /Show only this day/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(win(page)).toHaveCount(0)
  await expect(page).not.toHaveURL(/xm=/)
  await expect(page.locator('svg#chart')).toBeFocused()
  // Back closes it too.
  await page.mouse.click(at.x, at.y)
  await expect(win(page)).toBeVisible()
  await page.goBack()
  await expect(win(page)).toHaveCount(0)
})

test('arrows step to the points before and after, one read each, and stop at the ends', async ({ page }) => {
  await open(page, DAYS)
  const at = await hoverBusy(page)
  await page.mouse.click(at.x, at.y)
  await expect(win(page)).toBeVisible()
  await expect(win(page).locator('.xmo-sk')).toHaveCount(0)
  const first = await win(page).locator('.modal-title').textContent()
  const list = reads(page)
  await page.keyboard.press('ArrowLeft')
  await expect(win(page).locator('.modal-title')).not.toHaveText(first!)
  await expect(win(page).locator('.xmo-sk')).toHaveCount(0)
  expect(list).toHaveLength(1)
  await page.keyboard.press('ArrowRight')
  await expect(win(page).locator('.modal-title')).toHaveText(first!)
  await win(page).locator('[data-xmo-step=prev]').click()
  await expect(win(page).locator('.modal-title')).not.toHaveText(first!)
  // One step back is still one Back from closing.
  await page.goBack()
  await expect(win(page)).toHaveCount(0)
  // Walk to the end: the later arrow goes dead at the last point, and no arrow goes past it.
  await page.mouse.click(at.x, at.y)
  await expect(win(page)).toBeVisible()
  for (let i = 0; i < 12 && (await win(page).locator('[data-xmo-step=next]').isEnabled()); i++) await page.keyboard.press('ArrowRight')
  await expect(win(page).locator('[data-xmo-step=next]')).toBeDisabled()
  const last = await win(page).locator('.modal-title').textContent()
  await page.keyboard.press('ArrowRight')
  await expect(win(page).locator('.modal-title')).toHaveText(last!)
})

test('a step while one read is loading ignores its late answer', async ({ page }) => {
  await open(page, DAYS)
  const at = await hoverBusy(page)
  await page.mouse.click(at.x, at.y)
  await expect(win(page).locator('.xmo-sk')).toHaveCount(0)
  await page.route(/\/report\?.*limit=5/, async (route) => {
    await new Promise((r) => setTimeout(r, 700))
    await route.continue()
  })
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowRight')
  await expect(win(page).locator('.xmo-sk')).toHaveCount(0, { timeout: 10_000 })
  await page.waitForTimeout(1200)
  await expect(win(page).locator('[data-sum="people"]')).toContainText(peopleOf(at.text).toLocaleString('en-US'))
  await expect.poll(() => sourcesOf(page)).toBe(peopleOf(at.text))
})

test('the address reopens it after a reload, and a wrong or old value opens nothing', async ({ page }) => {
  await open(page, DAYS)
  const at = await hoverBusy(page)
  await page.mouse.click(at.x, at.y)
  await expect(win(page)).toBeVisible()
  const title = await win(page).locator('.modal-title').textContent()
  await page.reload()
  await expect(win(page)).toBeVisible({ timeout: 30_000 })
  await expect(win(page).locator('.modal-title')).toHaveText(title!)
  await open(page, DAYS + '&xm=2001-01-01')
  await expect(win(page)).toHaveCount(0)
  await open(page, DAYS + '&xm=nonsense')
  await expect(win(page)).toHaveCount(0)
  await open(page, DAYS + `&xm=${yesterday()}T12:00`)
  await expect(win(page)).toHaveCount(0)
})

test('keyboard: arrows pick a point on the chart and Enter opens it', async ({ page }) => {
  await open(page, DAYS)
  await page.locator('svg#chart').focus()
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft')
  await expect(card(page).first()).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(win(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(win(page)).toHaveCount(0)
  await expect(page.locator('svg#chart')).toBeFocused()
})

test('an hour: its window reads that hour, its total is the point, and it has no day button', async ({ page }) => {
  await open(page, HOURS())
  const list = reads(page)
  const at = await hoverBusy(page)
  await page.mouse.click(at.x, at.y)
  await expect(win(page)).toBeVisible()
  await expect(page).toHaveURL(/xm=\d{4}-\d{2}-\d{2}T\d{2}%3A00/)
  await expect(win(page).locator('.xmo-sk')).toHaveCount(0)
  await expect(win(page).locator('.modal-title')).toHaveText(/^\d{1,2} [A-Z][a-z]{2}, \d{2}:00$/)
  await expect(win(page).locator('[data-sum="people"]')).toContainText(peopleOf(at.text).toLocaleString('en-US'))
  await expect.poll(() => sourcesOf(page)).toBe(peopleOf(at.text))
  expect(list.filter((u) => u.includes('hour='))).toHaveLength(1)
  await expect(win(page).getByRole('button', { name: /Show only/ })).toHaveCount(0)
})

test('Show only this day sets the page to that day', async ({ page }) => {
  await open(page, DAYS)
  const at = await hoverBusy(page)
  await page.mouse.click(at.x, at.y)
  await win(page).getByRole('button', { name: /Show only this day/ }).click()
  await expect(win(page)).toHaveCount(0)
  await expect(page).toHaveURL(/from=(\d{4}-\d{2}-\d{2})&to=\1/)
  await expect(page).not.toHaveURL(/xm=/)
})

test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true })
  test('a tap reads the point, its More button opens the window as a full sheet in one column', async ({ page }) => {
    await open(page, DAYS, 390)
    const box = (await page.locator('svg#chart').boundingBox())!
    for (let f = 0.95; f > 0.1; f -= 0.1) {
      await page.touchscreen.tap(box.x + box.width * f, box.y + box.height * 0.5)
      const text = (await card(page).first().textContent({ timeout: 500 }).catch(() => null)) ?? ''
      if (peopleOf(text) > 0) break
    }
    const more = page.locator('.xmo-btn')
    await expect(more).toBeVisible()
    expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await more.tap()
    await expect(win(page)).toBeVisible()
    await expect(win(page).locator('[data-xmo]')).toHaveCount(4)
    const tops = await win(page).locator('[data-xmo]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)))
    expect(new Set(tops).size).toBe(1)
  })
})

test('a shared link offers none of it: no More, no pointer, and xm opens nothing', async ({ page, browser }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: await session('explore-moment-share'), url: API }])
  const site = await newSite(page, 'momentshare')
  for (let i = 0; i < 6; i++) await visit(page.request, site, i % 2 ? '/pricing' : '/home', { referrer: 'https://news.example/' })
  const made = (await (await page.request.post(`${API}/api/v1/sites/${site.id}/shares`, { headers: H, data: { name: 'All', period: '7d' } })).json()) as { url: string }
  const reader = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const tab = await reader.newPage()
  await tab.goto(made.url)
  await expect(tab.locator('#xp.on, .hd').first()).toBeVisible({ timeout: 20_000 })
  await tab.keyboard.press('e')
  await expect(tab.locator('svg#chart').first()).toBeVisible({ timeout: 20_000 })
  const box = (await tab.locator('svg#chart').first().boundingBox())!
  await tab.mouse.move(box.x + box.width * 0.97, box.y + box.height * 0.5)
  await expect(tab.locator('.xmo-see, .xmo-btn')).toHaveCount(0)
  await expect(tab.locator('svg#chart[data-open]')).toHaveCount(0)
  await tab.goto(made.url + (made.url.includes('?') ? '&' : '?') + `xm=${yesterday()}`)
  await expect(tab.locator('.modal.xdw')).toHaveCount(0)
  await reader.close()
})
