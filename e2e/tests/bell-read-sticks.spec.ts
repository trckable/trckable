// "Mark all read" sticks: with more than 100 rows in the bell, one click reads them all, and they are still read after going to
// another page and back and after a reload. The rows are answered here (the shared database holds other specs' rows), each
// with the read word the server's list gives it, taken from the real read state of this person (GET /me/bell-read).
import { expect, test } from './fixtures'
import { execFileSync } from 'node:child_process'
import { existsSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { API, HISTORY_DOMAIN } from '../playwright.config'
import { siteIdOf } from './bell-feed-kit'

test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for the bell')

const BIN = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../server/bin/trckabled')
const PASSWORD = 'bell read e2e password 1'

async function session(): Promise<string> {
  const file = join(process.env.TRCKABLE_DATA_DIR!, 'bell-read-session')
  try {
    openSync(file + '.lock', 'wx')
  } catch {
    for (let i = 0; i < 300 && !existsSync(file); i++) await new Promise((r) => setTimeout(r, 100))
    return readFileSync(file, 'utf8')
  }
  const email = `bellread-${Date.now()}@example.com`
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

test('Mark all read, with 150 rows, is still read after another page and back, and after a reload', async ({ page }) => {
  test.setTimeout(150_000)
  await page.context().addCookies([{ name: 'trckable_session', value: cookie, url: API }])
  const site = await siteIdOf(page, HISTORY_DOMAIN)
  const now = Math.floor(Date.now() / 1000)
  const rows = Array.from({ length: 150 }, (_, i) => ({ id: `down:readsticks${i}`, kind: 'down', site, at: now - 600 - i * 60, ended: now - 540 - i * 60 }))
  await page.route(/\/api\/v1\/me\/notifications$/, async (route) => {
    const state = (await (await page.request.get(`${API}/api/v1/me/bell-read`)).json()) as { read: string[]; upto: number }
    const marked = new Set(state.read)
    await route.fulfill({ json: { notifications: rows.map((r) => ({ ...r, read: marked.has(r.id) || (state.upto > 0 && r.at <= state.upto) })) } })
  })
  await page.setViewportSize({ width: 1440, height: 844 })
  const dot = page.locator('#bellDot')
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=live&v=`)
  await expect(dot).not.toHaveClass(/\boff\b/, { timeout: 20_000 })
  await page.locator('#bellBtn').click()
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/v1/me/bell-read') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Mark all read' }).click()
  expect((await saved).status()).toBe(200)
  await expect(dot).toHaveClass(/\boff\b/)
  // Another page and back, then a reload: nothing comes back unread.
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=explore&v=`)
  await page.goto(`${API}/${HISTORY_DOMAIN}?view=live&v=`)
  await page.reload()
  // At once, with no wait for the server's list: the rows this browser kept for the page are drawn read.
  await page.locator('#bellBtn').click()
  await expect(page.locator('.nf').first()).toBeVisible()
  await expect(page.locator('.nftools .lk3')).toBeDisabled()
  await expect(dot).toHaveClass(/\boff\b/)
  // This browser keeps no copy of the read marks.
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('bell:read')))).toEqual([])
})
