import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { units } from '../src/levels.js'
import { loadLevel } from '../src/memory.js'

const site = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch()
const errors = []
const key = 'hiyori.v1'
try {
  const context = await browser.newContext()
  context.setDefaultTimeout(12000)
  const page = await context.newPage(),
    other = await context.newPage()
  const requests = []
  for (const p of [page, other]) {
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
  }
  page.on('request', (req) => requests.push(decodeURIComponent(req.url())))
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto(site, { waitUntil: 'networkidle' })
  await button('开始学习').waitFor()
  const levelsRequested = () =>
    requests.filter((url) => /level[=_-]N[2-5]|dictionary\.json\?level/.test(url))
  assert.equal(levelsRequested().length, 0)
  assert.ok(!requests.some((url) => /voices[.-]/.test(url)))
  await other.goto(site + '#words')
  await other.locator('.entry').first().waitFor()
  await page.locator('nav a[href="#course"]').click()
  await button('N5').click()
  await page.locator('.unit').first().click()
  await loadLevel('N5')
  const list = units('N5', 0)[0]
  for (let i = 0; i < 9; i++) await button('下一个').click()
  await button('进入练习').click()
  for (let i = 0; i < 10; i++) {
    await button('慢速播放').waitFor()
    const answers = page.locator('dialog .answers button')
    const labels = await answers.allTextContents()
    // Always miss 会う, regardless of the order of the question or its distractors.
    await answers.nth(labels.findIndex((s) => s !== list[0].zh)).click()
    const correct = page.locator('.answers button.right')
    if (!(await correct.isDisabled())) await correct.click()
    await button('继续').click()
  }
  await button('慢速播放').waitFor()
  await page.locator('dialog input').fill('au')
  await button('检查答案').click()
  await button('继续').click()
  await page.locator('.result').waitFor()
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.done.includes('N5-0-0'), key)
  const before = await read()
  assert.equal(before.memory.N5v0.stage, 0)
  assert.ok(
    before.memory.N5v0.due - Date.now() <= 600000 && before.memory.N5v0.due > Date.now() + 480000,
  )
  assert.ok(Object.values(before.memory).every((m) => m.stage <= 1))
  assert.ok(!levelsRequested().some((url) => /N[234]/.test(url)))
  await other.locator('.entry .icon').first().click()
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.saved.length === 1, key)
  const after = await read()
  assert.deepEqual(after.memory, before.memory)
  assert.deepEqual(after.done, before.done)
  await button('完成').click()
  await page.locator('.avatar').click()
  await page.getByText('我的收藏', { exact: false }).first().waitFor()
  await page.locator('dialog .row-button').first().click()
  await page.locator('.entry').first().waitFor()
  assert.equal(await page.locator('.entry').count(), 1)
  await page.evaluate(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          lesson: 52,
          memory: { N5v0: { stage: 0, due: 100 } },
          saved: ['N5v0'],
          days: null,
        }),
      ),
    key,
  )
  await page.goto(site + '#home')
  await page.reload()
  await button('开始学习').waitFor()
  await page.locator('.due').click()
  await page.locator('.entry').getByText('会う', { exact: true }).waitFor()
  await page.reload()
  await page.locator('.entry').getByText('会う', { exact: true }).waitFor()
  // Open the same exam twice before creating its draft, then alternate tabs.
  for (const tab of [page, other]) {
    await tab.locator('nav a[href="#course"]').click()
    await tab.locator('.levels').getByText('N5', { exact: true }).click()
    await tab.locator('.test-start button').click()
  }
  await button('开始考试').click()
  await other.getByRole('button', { name: '继续考试' }).click()
  await other.locator('.exam-body').waitFor()
  const paper = (await read()).drafts.N5.paper
  for (let i = 0; i < 16; i++) {
    const tab = i % 2 ? other : page
    await tab
      .locator('.stephead')
      .getByText(i + 1 + ' / 16', { exact: true })
      .waitFor()
    await tab.locator('.answers button').nth(paper[i].choices.indexOf(paper[i].answer)).click()
    await tab.locator('dialog .bottom .primary').click()
  }
  for (const tab of [page, other]) await tab.locator('.report').waitFor()
  const final = await read()
  assert.equal(final.scores.N5.best, 16)
  assert.equal(final.scores.N5.attempts, 1)
  assert.ok(!final.drafts.N5)
  assert.deepEqual(errors, [])
  console.log(
    'Passed lazy loading, accessible quiz labels, review timing, shared exam across tabs and damaged profile recovery.',
  )
} catch (e) {
  console.error(errors)
  throw e
} finally {
  await browser.close()
}
