import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const site = process.env.SITE || 'http://127.0.0.1:5173/'
if (!['127.0.0.1', 'localhost'].includes(new URL(site).hostname))
  throw Error('Use a local test database')
const name = '学习者' + randomUUID().slice(0, 8)
const password = randomUUID()
const browser = await chromium.launch()
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } })
  const page = await context.newPage(),
    second = await context.newPage()
  context.setDefaultTimeout(15000)
  const errors = []
  for (const p of [page, second]) p.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const open = async () => {
    await page.locator('.auth-entry').click()
    await page.locator('input[name=username]').fill(name)
    await page.locator('input[name=password]').fill(password)
  }
  const logout = async () => {
    await page.locator('.auth-name').click()
    await button('退出登录').click()
    await page.locator('.auth-entry').waitFor()
    await second.locator('.auth-entry').waitFor()
  }
  await second.goto(site)
  await second.locator('.auth-entry').waitFor()
  await page.goto(site + '#words')
  await page.locator('.entry .icon').first().click()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('hiyori.v1'))?.saved.length === 1)
  await page.locator('.auth-entry').click()
  await button('还没有账号？立即注册').click()
  if (process.env.AUTH_SCREENSHOT) await page.screenshot({ path: process.env.AUTH_SCREENSHOT })
  await page.locator('input[name=username]').fill(name)
  await page.locator('input[name=password]').fill(password)
  await page.locator('input[name=confirm]').fill('different')
  await button('注册并登录').click()
  await page.getByText('两次输入的密码不一致。').waitFor()
  await page.locator('input[name=confirm]').fill(password)
  await page.locator('input[name=copy]').check()
  await button('注册并登录').click()
  await page.locator('.auth-name').waitFor()
  await second.locator('.auth-name').waitFor()
  assert.equal(await second.locator('.auth-name').innerText(), name)
  await page.reload()
  await page.locator('.auth-name').waitFor()
  assert.equal(await page.locator('.entry .icon.red').count(), 1)
  await page.locator('.entry .icon').nth(1).click()
  await page.waitForFunction(() =>
    Object.keys(localStorage).some(
      (k) => k.startsWith('hiyori.v1.user.') && JSON.parse(localStorage.getItem(k)).saved.length === 2,
    ),
  )
  for (const width of [320, 375, 851, 980, 1024, 1101, 1366]) {
    await page.setViewportSize({ width, height: 812 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow ' + width,
    )
  }
  assert.ok(!(await page.evaluate((p) => JSON.stringify(localStorage).includes(p), password)))
  await logout()
  assert.equal(await page.locator('.entry .icon.red').count(), 1)
  await open()
  await page.locator('input[name=password]').fill('wrong-password')
  await page.locator('form button[type=submit]').click()
  await page.getByText('用户名或密码错误。').waitFor()
  await page.locator('input[name=password]').fill(password)
  await page.locator('form button[type=submit]').click()
  await page.locator('.auth-name').waitFor()
  assert.equal(await page.locator('.entry .icon.red').count(), 2)
  await logout()
  assert.deepEqual(errors, [])
  console.log(
    'Registration, optional guest progress, reload, account isolation, sign-in, cross-tab logout and widths passed.',
  )
} finally {
  await browser.close()
}
