// Explore on a tablet (a folding phone's inner screen) and a phone: the numbers keep room for their words and figures, sit
// on one row, and the four cards have room for their tabs and rows. Chromium only.
import { expect, test, type Page } from './fixtures'
import { API, HISTORY_DOMAIN } from '../playwright.config'
import { session } from './session'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the layout')

let cookie = ''
test.beforeAll(async () => {
  cookie = await session('explore-tablet')
})

async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&period=7d&x=overview&v=`)
  await expect(page.locator('.xop-card')).toHaveCount(4, { timeout: 30_000 })
  await expect(page.locator('.xop-card .xop-sk')).toHaveCount(0)
  await expect(page.locator('.xop-top .sum').first()).toBeVisible()
}

/** What is squeezed: a number that does not fit its box, a label narrower than its longest word, a card or a tab strip wider than the room it has. */
async function squeezed(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = []
    const probe = document.createElement('span')
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'
    document.body.appendChild(probe)
    for (const card of document.querySelectorAll<HTMLElement>('.xop-top .sum')) {
      if (card.scrollWidth > card.clientWidth + 1) out.push(`number card overflows: ${card.textContent}`)
      for (const v of card.querySelectorAll<HTMLElement>('.sum-v')) if (v.scrollWidth > v.clientWidth + 1) out.push(`number clipped: ${v.textContent}`)
      for (const l of card.querySelectorAll<HTMLElement>('.sum-l')) {
        const style = getComputedStyle(l)
        probe.style.font = style.font
        const longest = Math.max(0, ...(l.textContent ?? '').split(/\s+/).map((w) => ((probe.textContent = w), probe.getBoundingClientRect().width)))
        if (l.clientWidth + 1 < longest) out.push(`label narrower than its longest word: ${l.textContent}`)
      }
    }
    probe.remove()
    for (const card of document.querySelectorAll<HTMLElement>('.xop-card')) {
      if (card.scrollWidth > card.clientWidth + 1) out.push(`card overflows: ${card.dataset.xone}`)
      for (const tab of card.querySelectorAll<HTMLElement>('[role=tab]')) if (tab.scrollWidth > tab.clientWidth + 1) out.push(`tab clipped: ${tab.textContent}`)
      for (const n of card.querySelectorAll<HTMLElement>('.xop-row .mk-n')) if (n.scrollWidth > n.clientWidth + 1) out.push(`row number clipped: ${n.textContent}`)
    }
    return out
  })
}

for (const [width, height, cols] of [
  [360, 800, 1],
  [820, 1000, 1],
  [900, 1100, 2],
  [1280, 900, 2],
] as const) {
  test(`at ${width} px: the numbers on one row, whole and level, and the cards in ${cols} column${cols > 1 ? 's' : ''} with room for their words`, async ({ page }) => {
    await open(page, width, height)
    const cards = page.locator('.xop-top .sum')
    expect(await cards.count()).toBeGreaterThanOrEqual(2)
    const at = await cards.evaluateAll((els) => els.map((e) => ({ top: Math.round(e.getBoundingClientRect().top), value: Math.round((e.querySelector('.sum-v') as HTMLElement).getBoundingClientRect().top - e.getBoundingClientRect().top) })))
    expect(new Set(at.map((c) => c.top)).size, 'one row of numbers').toBe(1)
    expect(new Set(at.map((c) => c.value)).size, 'the number sits at one height in every card').toBe(1)
    const lefts = await page.locator('.xop-card').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().left))).size)
    expect(lefts, 'columns of cards').toBe(cols)
    // Every tab of every card, in turn: none is squeezed.
    expect(await squeezed(page), 'on open').toEqual([])
    for (const id of ['sources', 'pages', 'audience', 'goals']) {
      const tabs = page.locator(`.xop-card[data-xone="${id}"] [role=tab]`)
      for (let i = 0; i < (await tabs.count()); i++) {
        await tabs.nth(i).click()
        expect(await squeezed(page), `${id} tab ${i}`).toEqual([])
      }
    }
  })
}
