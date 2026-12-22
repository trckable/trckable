// Moving between the tabs of Explore's four cards moves nothing: the header, the numbers and the cards keep their place and
// size, the page's width does not change (a scrollbar coming or going), Live stays hidden behind Explore, and one page is
// in the document after every switch.
import { expect, test, type Frame, type Page } from './fixtures'
import { API, HISTORY_DOMAIN } from '../playwright.config'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')
test.use({ viewport: { width: 1440, height: 900 } })

const URL = `${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&v=&x=overview`
const WATCHED = ['.hd', '.xop-top', '.xop-card[data-xone="sources"]', '.xop-card[data-xone="pages"]', '.xop-card[data-xone="audience"]', '.xop-card[data-xone="goals"]']

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-no-shift')
})

type Box = { x: number; y: number; w: number; h: number }
const rects = (f: Page | Frame) =>
  f.evaluate((sels) => {
    const out: Record<string, Box | null> = { page: { x: 0, y: 0, w: document.documentElement.clientWidth, h: 0 } }
    for (const s of sels) {
      const r = document.querySelector(s)?.getBoundingClientRect()
      out[s] = r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
    }
    return out
  }, WATCHED)

/** Every tab of every card, as "card:tab" (a tab is a button of the card's tab strip). */
async function tabs(f: Page | Frame): Promise<string[]> {
  return f.locator('.xop-card').evaluateAll((cards) =>
    cards.flatMap((c) => [...c.querySelectorAll('[role=tab]')].map((t) => `${(c as HTMLElement).dataset.xone}:${(t as HTMLElement).textContent}`)),
  )
}

async function click(f: Page | Frame, id: string) {
  const [card, name] = id.split(':')
  await f.locator(`.xop-card[data-xone="${card}"]`).getByRole('tab', { name, exact: true }).click()
  await f.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 250))))
}

async function walk(f: Page | Frame, host: () => Promise<number> | number) {
  await expect(f.locator('.xop-card')).toHaveCount(4)
  await expect(f.locator('.xop-card .xop-sk')).toHaveCount(0)
  const ids = await tabs(f)
  expect(ids.length).toBeGreaterThan(10)
  await click(f, ids[0])
  const base = await rects(f)
  const y = await host()
  for (const id of ids) {
    await click(f, id)
    const now = await rects(f)
    for (const one of ['#xp', '#xpBody', '.xop']) await expect(f.locator(one), `${one} after ${id}`).toHaveCount(1)
    // Clicking a tab below the fold brings it into view: things then stand higher on the screen, which is the scroll, not a shift.
    const scrolled = await f.evaluate(() => scrollY > 0)
    for (const [key, b] of Object.entries(base)) {
      if (!b) continue
      const n = now[key]
      expect(n, `${key} after ${id}`).not.toBeNull()
      // The page's width, and every box's place and size (the header grows shorter as it sticks, by design): a tab with fewer rows, or none, moves nothing.
      const keys = key === 'page' ? (['x', 'w'] as const) : key === '.hd' ? (['x', 'w'] as const) : scrolled ? (['x', 'w', 'h'] as const) : (['x', 'y', 'w', 'h'] as const)
      for (const k of keys) expect(Math.abs(n![k] - b[k]), `${key}.${k} after ${id}`).toBeLessThanOrEqual(0.5)
    }
    expect(await host(), `the outer page's scroll after ${id}`).toBe(y)
  }
}

test('no Explore tab moves the header, the numbers, the cards or the page width', async ({ page }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(URL)
  await walk(page, () => 0)
  // Live is not in the page behind Explore.
  await expect(page.locator('.view-pane[hidden]')).toHaveCount(1)
  expect(await page.locator('.view-pane:not([hidden]) #xp').count()).toBe(1)
})

// The app refuses to be framed, so the website's demo is checked by what moves a framing page: scrollIntoView scrolls every
// window above the one it is called in. A tab may move its own window (scrollTo), never ask for that.
test('a tab never asks the browser to scroll the pages above this one', async ({ page }) => {
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.addInitScript(() => {
    ;(window as unknown as { asked: number }).asked = 0
    Element.prototype.scrollIntoView = () => void ((window as unknown as { asked: number }).asked += 1)
  })
  await page.goto(URL)
  await page.evaluate(() => scrollTo(0, 200))
  await walk(page, () => page.evaluate(() => (window as unknown as { asked: number }).asked))
})
