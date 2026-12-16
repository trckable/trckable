// What the share specs share: the studio, opened on a site at a width.
import { expect, type Page } from './fixtures'
import { API, STEADY_DOMAIN } from '../playwright.config'

/** The studio over the briefing of a site, at `width`, with its first picture drawn. */
export async function openStudio(page: Page, width: number, cookie: string, domain = STEADY_DOMAIN) {
  await page.setViewportSize({ width, height: width < 500 ? 844 : 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${domain}?view=briefing&period=7d`)
  await expect(page.locator('#xp')).toBeVisible({ timeout: 20_000 })
  if (width < 768) {
    await page.locator('.xmore').click()
    await page.getByRole('menuitem', { name: 'Share a picture' }).click()
  } else await page.locator('.share-chip').click()
  const dialog = page.getByRole('dialog', { name: 'Share your numbers' })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.sd-preview img.sd-img:not(.is-out, .is-loader)')).toBeVisible({ timeout: 20_000 })
  return dialog
}

type Dialog = Awaited<ReturnType<typeof openStudio>>

/** Picks a period from the studio's period menu ("30 days", "All time", "Custom range"). */
export async function pickPeriod(page: Page, dialog: Dialog, name: string) {
  await dialog.getByRole('button', { name: /^Period/ }).click()
  await page.getByRole('menuitemradio', { name, exact: true }).click()
}

/** Picks a size from the size menu ("Post", "Square"). */
export async function pickSize(page: Page, dialog: Dialog, name: string) {
  await dialog.getByRole('button', { name: /^Size/ }).click()
  await page.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click()
}

/** The size names the open place offers, in the order of its menu. */
export async function sizeNames(page: Page, dialog: Dialog) {
  await dialog.getByRole('button', { name: /^Size/ }).click()
  const items = page.getByRole('menuitemradio')
  const names = (await items.allTextContents()).map((t) => t.replace(/\d+×\d+$/, ''))
  await page.keyboard.press('Escape')
  return names
}

/** Takes a custom range by clicking its first and last day in the calendar, stepping back through the months to find them. */
export async function pickDays(page: Page, dialog: Dialog, from: string, to: string) {
  await dialog.getByRole('button', { name: /^Period/ }).click()
  const cal = page.locator('.sd-cal')
  if (!(await cal.isVisible())) await page.getByRole('menuitemradio', { name: 'Custom range', exact: true }).click()
  for (const d of [from, to]) {
    const day = cal.locator(`[data-day="${d}"]`)
    while (!(await day.isVisible())) await cal.locator('.mn.prev:visible').first().click()
    await day.click()
  }
}
