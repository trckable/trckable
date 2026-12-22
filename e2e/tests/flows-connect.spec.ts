// "Connect ..." buttons inside Explore: what they open is the only dialog, or the topmost one over the window the button
// stands in, and Escape goes back one step.
import { expect, test, type Page } from './fixtures'
import { flowSession, LOOKS, openFlow, overlays } from './flows-kit'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the flows')

let cookie = ''
test.beforeAll(async () => {
  cookie = await flowSession()
})

const panel = (page: Page) => page.locator('#xp')

for (const look of LOOKS) {
  test.describe(`${look.width}px, ${look.scheme}`, () => {
    test('Connect crawler data opens its steps over Explore, and Escape returns to Explore', async ({ page }) => {
      await openFlow(page, cookie, look, '?view=briefing&x=ai')
      // Two entry points without crawler data: the tip under How to improve and the Crawlers section's empty state.
      const connect = page.locator('.modal.xdw').getByRole('button', { name: 'Connect crawler data' }).first()
      await expect(connect).toBeVisible({ timeout: 20_000 })
      await connect.click()
      // The steps lie over the window they were opened from.
      await expect.poll(async () => (await overlays(page)).at(-1)).toBe('Connect crawler data')
      await expect(panel(page)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect.poll(async () => (await overlays(page)).includes('Connect crawler data')).toBe(false)
      // One step back: the window is still there, over Explore, with the button in focus.
      await expect(page.locator('.modal.xdw')).toBeVisible()
      await expect(panel(page)).toHaveClass(/\bon\b/)
      await expect(connect).toBeFocused()
    })

    test('Connect Search Console opens the settings over Explore, and closing them returns to Explore', async ({ page }) => {
      await openFlow(page, cookie, look, '?view=briefing&period=7d&x=search')
      // Google's searches are the Keyword tab of the Sources card.
      await panel(page).locator('.xop-card[data-xone="sources"] .xop-empty').getByRole('button').click()
      await expect.poll(() => overlays(page)).toEqual(['Settings for history.example'])
      await expect(panel(page)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect.poll(() => overlays(page)).toEqual([])
      await expect(panel(page)).toHaveClass(/\bon\b/)
    })
  })
}
