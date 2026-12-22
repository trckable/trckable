// Explore tells the truth: every table and card is held to a site whose figures were counted by hand (truth-fixture.ts).
// What is shown equals the rows behind it, a share is a share of the people of the period, a bar is as long as its
// number says, the lines against the period before are the right multiples, and a table nothing was recorded for says
// so instead of listing zeros. Chromium only.
// A card lists five rows; the table in full is the details window's (a card's own table) or a More table's own.
import { expect, test, type Locator, type Page } from './fixtures'
import { API, TOKEN, TRUTH_DOMAIN } from '../playwright.config'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the numbers')

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-truth')
})

/** The tabs of the four cards: their table in full is the details window of the card's own tab (xw=1); every other table opens its window by its address alone. */
const CARD_TABS = ['channel', 'sources', 'utm', 'pages', 'entries', 'exits', 'countries', 'cities', 'devices', 'browsers', 'goals', 'funnels', 'earners']

/** The window a table is read in: a table is read in full there, every row of it. */
const win = (page: Page) => page.locator('.modal.xdw')

/** Opens one table of Explore over the fixture's last seven days (the period before it is the 23 people of the fixture). */
async function open(page: Page, tab: string) {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=${tab}${CARD_TABS.includes(tab) ? '&xw=1' : ''}`)
  await expect(win(page)).toBeVisible({ timeout: 30_000 })
  await expect(win(page).locator('.xloading, .mk-loading, .xop-sk')).toHaveCount(0)
}

interface Line {
  name: string
  n: number
  width: number
  /** The share of the period's people, for the tables that say it. */
  share: string | null
}

/** The rows of the open table, as drawn: the name, the people, the bar's length and, where the table draws one, the share. */
async function lines(page: Page): Promise<Line[]> {
  const rows = win(page).locator('.xdw-rows .xop-row, .xt .xrw')
  await expect(rows.first()).toBeVisible()
  return rows.evaluateAll((els) =>
    els.map((el) => ({
      name: el.querySelector('.mk-bar > span')!.textContent!.replace(/^\p{Regional_Indicator}{2}\s*/u, '').trim(),
      n: Number(el.querySelector('.mk-n')!.textContent!.replace(/[^\d]/g, '')),
      width: parseFloat((el.querySelector('.mk-bar i') as HTMLElement).style.width),
      share: el.querySelector('.sh')?.textContent?.trim() ?? null,
    })),
  )
}

/** Counts drawn as animated digits (a number-flow element): each digit wheel stands at its --current. */
const numbers = (els: Locator) =>
  els.evaluateAll((bs) => bs.map((b) => [...(b.firstElementChild?.shadowRoot?.querySelectorAll('[part~="integer-digit"]') ?? [])].map((d) => (d as HTMLElement).style.getPropertyValue('--current').trim()).join('')))

/** A table that equals the hand count: the rows, in that order, and the bars as long as their numbers say. */
async function expectTable(page: Page, want: [string, number][], people = 37) {
  const got = await lines(page)
  expect(got.map((x) => [x.name, x.n])).toEqual(want)
  const top = want[0][1]
  for (const [i, x] of got.entries()) {
    expect(x.width, `the bar of ${x.name} is its number over the top one`).toBeCloseTo((want[i][1] / top) * 100, 0)
    // Where a share is drawn it is of the people of the period, never of the rows on show.
    if (x.share === null) continue
    const p = (want[i][1] / people) * 100
    expect(x.share, `the share of ${x.name}`).toBe(p < 0.5 ? '<1%' : `${Math.round(p)}%`)
  }
}

const tableOf: [string, [string, number][]][] = [
  ['pages', [['/', 24], ['/pricing', 21], ['/blog', 4]]],
  ['exits', [['/pricing', 21], ['/', 12], ['/blog', 4]]],
  ['utm', [['launch', 3]]],
  ['countries', [['Germany', 21], ['United States', 9], ['United Kingdom', 7]]],
  ['regions', [['Berlin', 12], ['England', 7], ['Bavaria', 6], ['California', 5], ['Texas', 4], ['Hesse', 3]]],
  ['cities', [['Berlin', 12], ['London', 7], ['Munich', 6], ['San Francisco', 5], ['Austin', 4], ['Frankfurt', 3]]],
  ['devices', [['Desktop', 22], ['Mobile', 8], ['Tablet', 7]]],
  ['browsers', [['Chrome', 26], ['Firefox', 6], ['Safari', 5]]],
  ['bversion', [['Unknown', 37]]],
]

for (const [tab, want] of tableOf) {
  test(`${tab} is the hand count`, async ({ page }) => {
    await open(page, tab)
    await expectTable(page, want)
  })
}

test('the card shows the first five rows of the same count, and Details all of them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=cities`)
  const rows = page.locator('.xop-card[data-xone="audience"] .xop-row')
  await expect(rows).toHaveCount(5)
  await expect(rows.first().locator('.mk-bar > span')).toContainText('Berlin')
  await expect(rows.first().locator('.mk-n')).toHaveText('12')
  await page.locator('.xop-card[data-xone="audience"] [data-xdetails-open]').click()
  await expect(win(page).locator('.xdw-rows .xop-row')).toHaveCount(6)
})

test('sources is the hand count: each referring site, and Direct, with their people', async ({ page }) => {
  await open(page, 'sources')
  const rows = win(page).locator('.xdw-rows .xop-row')
  await expect(rows.first()).toBeVisible()
  const got = await rows.evaluateAll((els) => els.map((el) => [el.querySelector('.mk-bar > span')!.textContent!.trim(), Number(el.querySelector('.mk-n')!.textContent!.replace(/[^\d]/g, ''))]))
  expect(got).toEqual([['google.com', 18], ['Direct', 7], ['news.ycombinator.com', 5], ['chatgpt.com', 4]])
})

test('looking at just one source filters the period, with the standard chip, and the cross restores it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=overview`)
  await expect(page.locator('[data-sum="people"]')).toBeVisible({ timeout: 30_000 })
  const people = () => page.locator('[data-sum="people"] .sum-v').evaluate((e) => (e.textContent ?? '').replace(/\D/g, ''))
  await expect.poll(people).toBe('37')
  const rows = page.locator('.xop-card[data-xone="sources"] .xop-row')
  await expect(rows).toHaveCount(4)
  await rows.filter({ hasText: 'google.com' }).click()
  await expect(page.locator('.xchip2')).toContainText('Source: Google')
  await expect(page).toHaveURL(/xf=referrer/)
  await expect.poll(people).toBe('18')
  await expect(rows.first().locator('.mk-n')).toHaveText('18')
  await page.locator('.xchip2 button').click()
  await expect(page.locator('.xchip2')).toHaveCount(0)
  await expect.poll(people).toBe('37')
  await expect(rows).toHaveCount(4)
})

test('the numbers equal the hand count', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=overview`)
  await expect(page.locator('.xop-top .sum').first()).toBeVisible({ timeout: 30_000 })
  const digits = (key: string) => page.locator(`[data-sum="${key}"] .sum-v`).evaluate((e) => (e.textContent ?? '').replace(/\D/g, ''))
  // 37 people against 23 before is 61% more; no money and no checks: nothing is made up for them.
  await expect.poll(() => digits('people')).toBe('37')
  await expect(page.locator('[data-sum="people"] .sum-d')).toHaveText(/\+61%/)
  await expect(page.locator('[data-sum="money"]')).toHaveCount(0)
  // Bounced: 25 of 37 visits saw one page and signed nothing up (68%).
  await expect(page.locator('[data-sum="leave"] .sum-v')).toHaveText('68%')
})

test('the 4 who signed up are a number of the page', async ({ page }) => {
  // Imported visits carry no goal names, so the site says which goal is its signup, as its owner does in Settings.
  const auth = { Authorization: 'Bearer ' + TOKEN }
  const { sites } = (await (await page.request.get(`${API}/api/v1/sites`, { headers: auth })).json()) as { sites: { id: string; domain: string }[] }
  const url = `${API}/api/v1/sites/${sites.find((s) => s.domain === TRUTH_DOMAIN)!.id}/config`
  const now = (await (await page.request.get(url, { headers: auth })).json()) as Record<string, unknown>
  const config = (now.config ?? now) as Record<string, unknown>
  expect((await page.request.put(url, { headers: auth, data: { ...config, signup_goal: 'signup' } })).ok()).toBe(true)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=overview`)
  await expect(page.locator('[data-sum="people"]')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-sum="signups"] .sum-l')).toHaveText('Signed up')
  await expect(page.locator('[data-sum="signups"] .sum-v')).toHaveText('4')
})

test('a tab nothing was recorded for says so, with no row of zeros', async ({ page }) => {
  for (const tab of ['languages', 'screens', 'groups', 'outbound']) {
    await open(page, tab)
    await expect(win(page).locator('.xt .xrw, .xdw-rows .xop-row'), `${tab} lists nothing`).toHaveCount(0)
    await expect(win(page).locator('.xempty, .xe, .xdw-none'), `${tab} says there is nothing`).toBeVisible()
  }
})

test('a card tab nothing was recorded for says so in the card, with no row of zeros', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=overview`)
  const goals = page.locator('.xop-card[data-xone="goals"]')
  await goals.getByRole('tab', { name: 'Money' }).click()
  await expect(goals.locator('.xop-empty')).toBeVisible()
  await expect(goals.locator('.xop-row')).toHaveCount(0)
})

test('speed that no visit measured says so and lists no pages', async ({ page }) => {
  await open(page, 'speed')
  await expect(win(page).locator('.xempty')).toContainText('No page measured yet')
  await expect(win(page).locator('.xt .xrw')).toHaveCount(0)
  await expect(win(page).locator('.sumrow .sum')).toHaveCount(0)
})

test('what needs payments shows no figures that are not there', async ({ page }) => {
  test.slow() // six windows, one after the other
  for (const tab of ['sales', 'revmap', 'sells', 'payments', 'vsale', 'toconvert']) {
    await open(page, tab)
    const lock = win(page).locator('.lkc')
    await expect(lock, `${tab} asks for the payments`).toBeVisible()
    // No example amounts stand where this site's own will be.
    await expect(lock.locator('.lkc-s, .lkc-tag')).toHaveCount(0)
    await expect(lock).not.toContainText(/\$\s?\d/)
  }
  // The Earners tab says the same in its card, and Google's searches ask to be connected: neither shows a figure.
  await page.goto(`${API}/${TRUTH_DOMAIN}?view=briefing&period=7d&x=overview`)
  const goals = page.locator('.xop-card[data-xone="goals"]')
  await goals.getByRole('tab', { name: 'Money' }).click()
  await expect(goals.locator('.xop-empty')).not.toContainText(/\$\s?\d/)
  const sources = page.locator('.xop-card[data-xone="sources"]')
  await sources.getByRole('tab', { name: 'Keyword' }).click()
  await expect(sources.locator('.xop-empty')).not.toContainText(/\$\s?\d|\d/)
})

test('goals and the funnel count the people who got there', async ({ page }) => {
  await open(page, 'funnels')
  // Seen the home page: 24. Then the pricing page after it: 12. Then signed up: 4.
  await expect(win(page).locator('.mf')).toBeVisible()
  const steps = win(page).locator('.mf .fs-heads li:not(.ghost) b')
  await expect(steps).toHaveCount(3)
  await expect.poll(() => numbers(steps)).toEqual(['24', '12', '4'])
  // The goals are their own table: the one goal, reached by the 4 who signed up.
  await open(page, 'goals')
  await expect(win(page).locator('.gl-row .gl-n')).toHaveText(['4'])
})

test('the other tables of a site with no payments or robots show no error and no placeholder', async ({ page }) => {
  for (const tab of ['highlights', 'overtime', 'hours', 'flow', 'retention', 'people', 'mentions']) {
    await open(page, tab)
    await expect(win(page), `${tab} did not fail`).not.toContainText(/couldn.t|failed|error/i)
    await expect(win(page), `${tab} has no sample`).not.toContainText(/sample/i)
  }
})

test('the report lists as many rows as it is asked for, up to a hundred', async ({ request }) => {
  const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10)
  const auth = { Authorization: 'Bearer ' + TOKEN }
  const sites = ((await (await request.get(`${API}/api/v1/sites`, { headers: auth })).json()) as { sites: { id: string; domain: string }[] }).sites
  const site = sites.find((x) => x.domain === TRUTH_DOMAIN)!.id
  const rows = async (limit: string) => {
    const r = await request.get(`${API}/api/v1/sites/${site}/report?from=${day(6)}&to=${day(0)}${limit}&deep=1`, { headers: auth })
    expect(r.ok()).toBe(true)
    const j = (await r.json()) as { current: { kpis: { visitors: number }; dims: Record<string, { value: string; visitors: number }[]> } }
    return j.current
  }
  const one = await rows('&limit=2')
  expect(one.dims.city.map((x) => [x.value, x.visitors])).toEqual([['Berlin', 12], ['London', 7]])
  const all = await rows('&limit=100')
  expect(all.dims.city).toHaveLength(6)
  expect(all.kpis.visitors).toBe(37)
  // No row has more people than the period had, and the rows of a breakdown every visit has one of add up to them.
  for (const dim of ['country', 'device', 'browser', 'channel']) expect(all.dims[dim].reduce((p, x) => p + x.visitors, 0), dim).toBe(37)
})
