// The surge card: the site is far busier than usual right now. What the server
// finds is given by the browser here (its rules are tested in Go); the card, its
// Only and See it, the story (told from a notice) and the way it comes up in Live and in Data are real.
//   SURGE_SHOTS=/some/folder  also takes the pictures for review.
import { expect, test, type Page } from './fixtures'
import { mkdirSync } from 'node:fs'
import { API } from '../playwright.config'
import { session, withoutPayments } from './session'

const SHOTS = process.env.SURGE_SHOTS
const DOMAIN = 'example.com'
const now = Math.floor(Date.now() / 1000)

const surge = {
  id: `surge_${Date.now()}`,
  started: now,
  online: 53,
  usual: 20,
  times: 2.7,
  story: { at: now, sources: [{ name: 'Facebook', n: 34 }, { name: 'Google', n: 6 }], pages: [{ name: '/blog/launch-post', n: 30 }], series: [18, 22, 19, 21, 20, 23, 19, 22, 40, 53, 49, 31], step: 5, start: now - 20 * 60, peak: 53, peak_at: now - 15 * 60, now: 31, mobile: 30, devices: 40, countries: [{ country: 'AL', n: 20 }, { country: 'US', n: 8 }] },
  why: { source: 'Facebook', source_dim: 'referrer', source_value: 'l.facebook.com', source_n: 34, source_usual: 2, page: '/blog/launch-post', page_n: 30, before: 20, minutes: 15 },
}

let cookie = ''
test.beforeAll(async ({ browser }) => {
  cookie = await session('surge')
  // A visit, so the site has had one (it opens in Live).
  const ctx = await browser.newContext()
  const p = await ctx.newPage()
  await p.goto(`/r/surge-${Date.now()}/index.html`)
  await p.waitForTimeout(1500)
  await ctx.close()
})

async function open(page: Page, view: 'live' | 'data', width = 1280, moment = surge) {
  await withoutPayments(page)
  await page.route(/\/api\/v1\/sites\/[^/]+\/surge$/, (r) => r.fulfill({ json: { surge: moment } }))
  await page.route(/\/api\/v1\/sites\/[^/]+\/surges\/near/, (r) => r.fulfill({ json: { surge: moment } }))
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`${API}/${DOMAIN}?view=${view}`)
}

const card = (page: Page) => page.getByRole('complementary', { name: 'Busy' })
const story = (page: Page) => page.getByRole('dialog', { name: 'The busy moment' })
const tell = (page: Page) => page.evaluate((id) => window.dispatchEvent(new CustomEvent('trckable:surge-story', { detail: id })), surge.id)

async function shoot(page: Page, name: string) {
  if (!SHOTS) return
  mkdirSync(SHOTS, { recursive: true })
  const width = page.viewportSize()!.width
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${SHOTS}/${name}-${width}-${scheme}.png` })
  }
}

test('the card comes up in Live and in Data: a number, a chip, the source, two quiet actions', async ({ page }) => {
  await open(page, 'live')
  await expect(card(page)).toBeVisible({ timeout: 30_000 })
  await expect(card(page)).toContainText('Busy right now')
  await expect(card(page).locator('.bz-count')).toHaveText('53')
  await expect(card(page).locator('.bz-chip')).toHaveText('2.7× usual')
  await expect(card(page).locator('.bz-source')).toContainText('Facebook')
  await expect(card(page).locator('.bz-page')).toHaveText('/blog/launch-post')
  await expect(card(page).getByRole('button', { name: 'Only Facebook' })).toBeVisible()
  await expect(card(page).getByRole('button', { name: 'See it in Explore' })).toBeVisible()
  await shoot(page, 'surge-card')
  await open(page, 'data')
  await expect(card(page)).toBeVisible({ timeout: 30_000 })
})

test('the entrance, in three frames', async ({ page }) => {
  test.skip(!SHOTS, 'pictures only')
  await open(page, 'live')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await expect(card(page)).toBeAttached({ timeout: 30_000 })
  mkdirSync(SHOTS!, { recursive: true })
  const clip = { x: 1280 - 400, y: 900 - 520, width: 400, height: 440 }
  for (const [i, ms] of [0, 220, 700].entries()) {
    await page.waitForTimeout(ms)
    await page.screenshot({ path: `${SHOTS}/surge-entrance-${i + 1}.png`, clip })
  }
})

test('Live has no busy line, even when the server says the site is busier than usual', async ({ page }) => {
  const busier = {
    now: 53, baseline: true, usual: 20, low: 15, high: 25, state: 'busier', since: now - 15 * 60, rest: 1,
    why: [{ dim: 'source', value: 'Facebook', now: 34, usual: 2, plus: 32 }],
  }
  await page.route(/\/api\/v1\/sites\/[^/]+\/busier$/, (r) => r.fulfill({ json: busier }))
  await open(page, 'live', 1440)
  await expect(page.locator('.lbign').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.live-busier-line')).toHaveCount(0)
})

test('on a phone the story is a sheet that fills the screen; See it in Explore lands on the moment', async ({ page }) => {
  await open(page, 'live', 390)
  await expect(card(page)).toBeVisible({ timeout: 30_000 })
  await shoot(page, 'surge-card')
  await tell(page)
  await expect(story(page)).toBeVisible()
  await expect(story(page)).toContainText('20 → 53 in 15 min')
  const box = await story(page).boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(389)
  expect(box!.height).toBeGreaterThanOrEqual((await page.evaluate(() => window.innerHeight)) - 1)
  await shoot(page, 'surge-story')
  await story(page).getByRole('button', { name: 'See it in Explore' }).click()
  await expect(page).toHaveURL(new RegExp(`[?&]sg=${surge.started}`))
  await expect(page).toHaveURL(/[?&]bucket=hour/)
  await expect(page).toHaveURL(/[?&]compare=custom/)
  await expect(page).not.toHaveURL(/[?&]f=/)
  await expect(page).not.toHaveURL(/[?&]xf=/)
  await expect(card(page)).toHaveCount(0)
  await page.reload()
  await page.waitForTimeout(1500)
  await expect(card(page)).toHaveCount(0)
})

test('See it in Explore on the card opens the one page for the moment, by the hour against a week earlier, with numbers from that range', async ({ page }) => {
  await open(page, 'live', 1280)
  await expect(card(page)).toBeVisible({ timeout: 30_000 })
  await card(page).getByRole('button', { name: 'See it in Explore' }).click()
  await expect(page).toHaveURL(/[?&]x=overview/)
  await expect(page.locator('.xop')).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveURL(new RegExp(`[?&]sg=${surge.started}`))
  await expect(page).toHaveURL(/[?&]bucket=hour/)
  await expect(page).toHaveURL(/[?&]compare=custom/)
  await expect(page).toHaveURL(/[?&]cfrom=/)
  await expect(page).not.toHaveURL(/[?&]xf=/)
  await expect(page).not.toHaveURL(/x=changed/)
  // No line over the page: the moment is on the chart, a band behind the line and a marker on the lane; its tip is shut, so the chart is clear, and a click opens it.
  await expect(page.locator('.surge-banner')).toHaveCount(0)
  await expect(page.locator('.surge-band').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.surge-mark').first()).toHaveText(/Busy/)
  await expect(page.locator('.surge-tip')).toHaveCount(0)
  await page.locator('.surge-mark').first().click()
  const tip = page.locator('.surge-tip').first()
  await expect(tip).toBeVisible()
  await tip.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('.surge-tip')).toHaveCount(0)
  await page.locator('.surge-mark').first().click()
  // "Only Facebook" on the tip narrows Explore's own filters (xf), never the old f.
  await page.locator('.surge-tip').getByRole('button', { name: /Facebook/ }).click()
  await expect(page).toHaveURL(/[?&]xf=/)
  await expect(page).not.toHaveURL(/[?&]f=/)
})

test('an old What changed address with a moment opens the one page, marked, and one Back leaves', async ({ page }) => {
  await open(page, 'live', 1280)
  await expect(card(page)).toBeVisible({ timeout: 30_000 })
  await card(page).getByRole('button', { name: 'See it in Explore' }).click()
  await expect(page.locator('.surge-band').first()).toBeVisible({ timeout: 20_000 })
  const old = page.url().replace(/([?&])x=overview/, '$1x=changed')
  expect(old).toContain('x=changed')
  await page.goto(`${API}/${DOMAIN}?view=live`)
  await page.goto(old)
  await expect(page.locator('.xop')).toBeVisible({ timeout: 30_000 })
  await expect(page).toHaveURL(/[?&]x=overview/)
  await expect(page).not.toHaveURL(/x=changed/)
  await expect(page).toHaveURL(new RegExp(`[?&]sg=${surge.started}`))
  await expect(page).toHaveURL(/[?&]bucket=hour/)
  await expect(page.locator('.surge-band').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.surge-mark').first()).toHaveText(/Busy/)
  await page.goBack()
  await expect(page).toHaveURL(/view=live/)
  await expect(page).not.toHaveURL(/x=(changed|overview)/)
})

test('opened from a notification the story is one opaque card, at most 600px wide', async ({ page }) => {
  await open(page, 'live', 1440)
  await expect(card(page)).toBeVisible({ timeout: 30_000 })
  await card(page).getByRole('button', { name: 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
  // What the notification list does: asks for the surge's story by its id.
  await tell(page)
  await expect(story(page)).toBeVisible()
  const look = await story(page).evaluate((el) => {
    const c = getComputedStyle(el)
    const probe = document.createElement('i')
    probe.style.color = c.backgroundColor
    document.body.append(probe)
    const [r, g, b, a = '1'] = getComputedStyle(probe).color.match(/[\d.]+/g)!
    probe.remove()
    return { alpha: Number(a), solid: !c.backgroundImage.includes('url('), rgb: [r, g, b] }
  })
  expect(look.alpha).toBe(1)
  const box = await story(page).boundingBox()
  expect(box!.width).toBeLessThanOrEqual(600)
  await expect(story(page).getByRole('img', { name: /People online in the last hour/ })).toBeVisible()
  await shoot(page, 'surge-notification')
})


const longPage = `/news/raimonda-sino-plani-individual-i-zhvp-se-2026-${'x'.repeat(60)}-2024`
const longMoment = { ...surge, ended: now + 600, why: { ...surge.why, page: longPage } }

