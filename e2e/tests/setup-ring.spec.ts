// The setup ring in the header: it opens a panel (the next step as a card, the rest as rows) whose actions land on the right place, the panel is a bottom sheet on
// a phone, "Not for me" lowers what counts and moves the row to More, and once everything counted is done the ring is
// a check for seven days and then gone.
// Pictures for the review: SR_SHOTS=<folder> SR_SCHEME=light|dark.
import { expect, test, type Locator, type Page } from './fixtures'
import { API } from '../playwright.config'
import { session } from './session'

const SHOTS = process.env.SR_SHOTS
const SCHEME = process.env.SR_SCHEME === 'light' ? 'light' : 'dark'
const DOMAIN = `ring-${Date.now()}.example.org`

// Motion off: CI's WebKit draws without a graphics chip, and a new site's moving light left it 14 frames in 30 seconds, so a click never landed.
test.use({ colorScheme: SCHEME, contextOptions: { reducedMotion: 'reduce' } })
test.describe.configure({ mode: 'serial' })

let cookie = ''
let site = ''

test.beforeAll(async ({ request }) => {
  cookie = await session('setup-ring')
  const H = { 'X-Trckable-Request': '1', 'Content-Type': 'application/json', Cookie: `trckable_session=${cookie}` }
  const made = await request.post(`${API}/api/v1/sites`, { headers: H, data: { domain: DOMAIN } })
  expect(made.ok()).toBe(true)
  site = ((await made.json()) as { id: string }).id
  // The optional steps but Payments are not for this site: five count, with Payments one of them.
  for (const item of ['funnel', 'search', 'crawlers', 'proxy']) expect((await request.put(`${API}/api/v1/sites/${site}/setup/skip/${item}`, { headers: H })).ok()).toBe(true)
})

async function open(page: Page) {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${DOMAIN}`)
  await expect(page.locator('.hd #siteBtn')).toBeVisible()
  // A site this browser has not read yet shows its ring at the next look (it would push the header otherwise): read it, look again.
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith('trckable:ring:state:')), undefined, { timeout: 15_000 })
  await page.reload()
  await expect(page.locator('.hd #siteBtn')).toBeVisible()
}

async function shot(page: Page, name: string, width: number) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${width}-${SCHEME}.png` })
}

test('the ring opens a panel and an action lands on the place that does it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  const ring = page.locator('.ringb')
  await expect(ring).toBeVisible({ timeout: 15_000 })
  await expect(ring).toHaveAttribute('aria-label', /set up/)
  // Right of the site switcher.
  const site_ = await page.locator('.hd #siteBtn').boundingBox()
  const at = await ring.boundingBox()
  expect(at!.x).toBeGreaterThan(site_!.x + site_!.width - 1)
  await ring.click()
  const panel = page.locator('.setupmenu.on')
  await expect(panel).toBeVisible()
  await expect(panel).toContainText('Hide')
  await shot(page, 'setup-ring', 1440)
  // The open steps are rows with a small button; your own visits are an extra, not counted, behind the More link.
  await expect(panel.locator('.sprow').first()).toBeVisible()
  await expect(panel.locator('[data-step="own_visits"]')).toHaveCount(0)
  await panel.getByRole('button', { name: /^More \(/ }).click()
  await panel.locator('[data-step="own_visits"]').getByRole('button', { name: /Your own visits left out/ }).click()
  await expect(page.getByRole('button', { name: 'Add my current IP' })).toBeVisible()
})

test('a phone opens the panel as a sheet at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  await page.locator('.ringb').click({ timeout: 15_000 })
  const panel = page.locator('.setupmenu.on')
  await expect(panel).toBeVisible()
  const box = await panel.boundingBox()
  expect(Math.round(box!.y + box!.height)).toBe(844)
  // The sheet spans the page: a browser with classic scrollbars (WebKit's) takes 10 px of the 390 for its own.
  expect(Math.round(box!.width)).toBe(await page.evaluate(() => document.documentElement.clientWidth))
  await shot(page, 'setup-ring', 390)
})

test('Not for me on Payments lowers what counts and moves the row to More', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  // A site that has had events is not on its setup screen, so its steps are open (on it they wait for the first visit).
  await page.route(/\/api\/v1\/sites\/[^/]+\/events/, (route) => route.fulfill({ json: { events: [{}] } }))
  await open(page)
  const reads: string[] = []
  page.on('request', (r) => r.method() === 'GET' && /\/setup$/.test(new URL(r.url()).pathname) && reads.push(r.url()))
  await page.locator('.ringb').click({ timeout: 15_000 })
  const panel = page.locator('.setupmenu.on')
  await expect(page.locator('.ringb .rtext')).toHaveText('0/4')
  // Open for a while, the panel does not ask again and again (one look at most for opening it).
  await page.waitForTimeout(10_000)
  expect(reads.length, 'checklist reads while the panel is open').toBeLessThanOrEqual(2)
  await panel.locator('[data-step="payments"]').getByRole('button', { name: 'More' }).click()
  await panel.getByRole('menuitem', { name: 'I don’t sell online' }).click()
  await expect(page.locator('.ringb .rtext')).toHaveText('0/3')
  await expect(panel.locator('[data-step="payments"]')).toHaveCount(0)
  await panel.getByRole('button', { name: /^More \(/ }).click()
  await expect(panel.locator('[data-step="payments"] button', { hasText: 'Bring back' })).toBeVisible()
  await panel.locator('[data-step="payments"] button', { hasText: 'Bring back' }).click()
  await expect(page.locator('.ringb .rtext')).toHaveText('0/4')
})

test('the step menu and the site type menu open under their buttons, inside the window', async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const H = { 'X-Trckable-Request': '1', 'Content-Type': 'application/json', Cookie: `trckable_session=${cookie}` }
  expect((await request.put(`${API}/api/v1/sites/${site}/setup/kind`, { headers: H, data: { kind: 'saas' } })).ok()).toBe(true)
  await page.route(/\/api\/v1\/sites\/[^/]+\/events/, (route) => route.fulfill({ json: { events: [{}] } }))
  await open(page)
  await page.locator('.ringb').click({ timeout: 15_000 })
  const panel = page.locator('.setupmenu.on')
  await expect(panel).toBeVisible()
  const inside = async (menu: Locator, button: Locator) => {
    await expect(menu).toBeVisible()
    const m = (await menu.boundingBox())!
    const b = (await button.boundingBox())!
    const vp = page.viewportSize()!
    expect(m.x).toBeGreaterThanOrEqual(0)
    expect(m.y).toBeGreaterThanOrEqual(0)
    expect(m.x + m.width).toBeLessThanOrEqual(vp.width)
    expect(m.y + m.height).toBeLessThanOrEqual(vp.height)
    expect(m.y).toBeGreaterThanOrEqual(b.y + b.height - 1) // below the button
    // A menu opens towards the middle of the window: from the button's left edge when the button is in the left half, else to its right edge.
    const fromLeft = b.x + b.width / 2 < vp.width / 2
    expect(Math.abs(fromLeft ? m.x - b.x : m.x + m.width - (b.x + b.width))).toBeLessThanOrEqual(1)
  }
  const dots = panel.locator('[data-step="payments"]').getByRole('button', { name: 'More' })
  await dots.click()
  await inside(page.getByRole('menu', { name: 'More' }), dots)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/setup-step-menu-1440-${SCHEME}.png`, scale: 'css' })
  await page.keyboard.press('Escape')
  const chip = panel.locator('.schip')
  await chip.click()
  await inside(page.getByRole('menu', { name: 'Site type' }), chip)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/setup-kind-menu-1440-${SCHEME}.png`, scale: 'css' })
})

test('everything done: the panel shows the check and All set, like the header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route(/\/api\/v1\/sites\/[^/]+\/setup$/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    body.items = body.items.map((i: { counted: boolean; done: boolean }) => ({ ...i, done: i.counted ? true : i.done }))
    body.done = body.counted
    body.all_set = true
    await route.fulfill({ response: res, json: body })
  })
  await page.addInitScript(([id, ms]) => localStorage.setItem('trckable:ring:done', JSON.stringify({ [id as string]: Date.now() - (ms as number) })), [site, 86_400_000])
  await open(page)
  await page.locator('.ringb[data-ring="check"]').click({ timeout: 15_000 })
  const head = page.locator('.setupmenu.on .shead')
  await expect(head).toHaveText('All set')
  await expect(head.locator('.rtick')).toHaveCount(1)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/setup-allset-1440-${SCHEME}.png` })
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

test('everything done: a check for seven days, then no ring', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route(/\/api\/v1\/sites\/[^/]+\/setup$/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    body.items = body.items.map((i: { counted: boolean; done: boolean }) => ({ ...i, done: i.counted ? true : i.done }))
    body.done = body.counted
    body.all_set = true
    await route.fulfill({ response: res, json: body })
  })
  const stamp = (days: number) => page.addInitScript(([id, ms]) => localStorage.setItem('trckable:ring:done', JSON.stringify({ [id as string]: Date.now() - (ms as number) })), [site, days * 86_400_000])
  await stamp(1)
  await open(page)
  await expect(page.locator('.ringb[data-ring="check"]')).toBeVisible({ timeout: 15_000 })
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

test('after seven days the check is gone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route(/\/api\/v1\/sites\/[^/]+\/setup$/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    body.items = body.items.map((i: { counted: boolean; done: boolean }) => ({ ...i, done: i.counted ? true : i.done }))
    body.done = body.counted
    body.all_set = true
    await route.fulfill({ response: res, json: body })
  })
  await page.addInitScript(([id, ms]) => localStorage.setItem('trckable:ring:done', JSON.stringify({ [id as string]: Date.now() - (ms as number) })), [site, 8 * 86_400_000])
  await open(page)
  await expect(page.locator('.hd #siteBtn')).toBeVisible()
  await page.waitForTimeout(4000) // past the first read
  await expect(page.locator('.ringb')).toHaveCount(0)
  await page.unrouteAll({ behavior: 'ignoreErrors' })
})

test('Add a site asks the kind after the domain: a choice is saved, Skip saves none', async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  const H = { 'X-Trckable-Request': '1', Cookie: `trckable_session=${cookie}` }
  const kindOf = async (domain: string) => {
    const sites = ((await (await request.get(`${API}/api/v1/sites`, { headers: H })).json()) as { sites: { id: string; domain: string }[] }).sites
    const id = sites.find((s) => s.domain === domain)!.id
    return ((await (await request.get(`${API}/api/v1/sites/${id}/setup`, { headers: H })).json()) as { kind: { value: string; chosen: boolean } }).kind
  }
  const wizard = page.getByRole('dialog', { name: 'Add a site' })
  for (const [name, pick] of [['picked', 'Shop'], ['skipped', null]] as const) {
    const domain = `kind-${name}-${Date.now()}.example.org`
    await page.goto(`${API}/${DOMAIN}?add=site`)
    await wizard.getByLabel('Domain').fill(domain)
    await wizard.getByLabel('Domain').press('Enter')
    await expect(wizard.getByRole('group', { name: 'Kind' })).toBeVisible({ timeout: 15_000 })
    await expect(wizard.getByRole('button', { name: 'Continue' })).toBeDisabled()
    if (pick) {
      await wizard.getByRole('button', { name: pick }).click()
      await wizard.getByRole('button', { name: 'Continue' }).click()
    } else {
      await wizard.getByRole('button', { name: 'Skip' }).click()
    }
    await expect(wizard.getByRole('tablist', { name: 'How to install' })).toBeVisible()
    const kind = await kindOf(domain)
    expect(kind.chosen).toBe(pick !== null)
    if (pick) expect(kind.value).toBe('shop')
  }
})

// One indicator at a time in the header: the ring while setup is open, the verified seal once the ring has gone.
const verifiedSites = (page: Page) =>
  page.route(/\/api\/v1\/sites$/, async (route) => {
    const res = await route.fetch()
    const now = Math.floor(Date.now() / 1000)
    const body = (await res.json()) as { sites: object[] }
    const sites = body.sites.map((s) => ({ ...s, verified: { sources: [{ kind: 'payments', provider: 'stripe', ok: true, since: now - 86_400, checked: now, detail: '' }] } }))
    await route.fulfill({ response: res, json: { ...body, sites } })
  })
const allDone = (page: Page) =>
  page.route(/\/api\/v1\/sites\/[^/]+\/setup$/, async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    body.items = body.items.map((i: { counted: boolean; done: boolean }) => ({ ...i, done: i.counted ? true : i.done }))
    body.done = body.counted
    body.all_set = true
    await route.fulfill({ response: res, json: body })
  })

for (const width of [1440, 948, 390]) {
  test(`${width}px: while setup is open the header has no verified seal`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await verifiedSites(page)
    await open(page)
    await page.waitForTimeout(3500)
    await expect(page.locator('.hd .vf-sealbtn')).toHaveCount(0)
    if (width > 1100 || width <= 700) await expect(page.locator('.hd .ringb')).toBeVisible()
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })

  test(`${width}px: once the ring has gone the seal takes its slot`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await verifiedSites(page)
    await allDone(page)
    await page.addInitScript(([id, ms]) => localStorage.setItem('trckable:ring:done', JSON.stringify({ [id as string]: Date.now() - (ms as number) })), [site, 8 * 86_400_000])
    await open(page)
    await expect(page.locator('.hd .ringb')).toHaveCount(0)
    await expect(page.locator('.hd .ringw.seal-slot .vf-sealbtn')).toBeVisible({ timeout: 15_000 })
    await shot(page, 'seal-slot', width)
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })
}
