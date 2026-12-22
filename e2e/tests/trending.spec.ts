// The one page's ⋯ menu: Notes and the daily email live there, and the email preview opens from it. Chromium only.
import { expect, test, type Page } from './fixtures'
import { execFileSync } from 'node:child_process'
import { existsSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { API, HISTORY_DOMAIN } from '../playwright.config'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the panel')

const BIN = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../server/bin/trckabled')
const PASSWORD = 'trending e2e password 1'

// One session for every test of the file, made by whichever worker gets there first (signing in is rate limited).
async function session(): Promise<string> {
  const file = join(process.env.TRCKABLE_DATA_DIR!, 'trending-session')
  try {
    openSync(file + '.lock', 'wx')
  } catch {
    for (let i = 0; i < 300 && !existsSync(file); i++) await new Promise((r) => setTimeout(r, 100))
    return readFileSync(file, 'utf8')
  }
  const email = `trending-${Date.now()}@example.com`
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


test('Notes and the daily email are in the ⋯ menu, not on the page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&x=overview&period=7d&v=`)
  await expect(page.locator('#xp .xop')).toBeVisible()
  await expect(page.locator('#xp .xop').getByRole('button', { name: /^(Notes|Daily email)/ })).toHaveCount(0)
  await page.locator('#xp [data-xm=more]').click()
  await expect(page.locator('#xp [data-daily]')).toBeVisible()
  await page.locator('#xp [data-notes]').click()
  await expect(page.getByText('All notes')).toBeVisible()
})

test('the daily email preview opens from the ⋯ menu with its lines', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=briefing&x=overview&period=7d&v=`)
  await expect(page.locator('#xp .xop')).toBeVisible()
  await page.locator('#xp [data-xm=more]').click()
  await page.locator('#xp [data-mail]').click()
  const sheet = page.locator('.mailpv')
  await expect(sheet).toBeVisible({ timeout: 15_000 })
  await expect(sheet).toContainText('From')
  await expect(sheet).toContainText('trckable')
  await expect(sheet.locator('.mh')).toBeVisible()
})
