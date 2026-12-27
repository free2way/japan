import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { scenes } from '../src/scenes.js'
import { levels } from '../src/levels.js'
const browser = await chromium.launch({
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
page.setDefaultTimeout(12000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
const click = (s) => page.locator(s).first().click()
const text = (s) => page.getByText(s, { exact: true }).first().click()
const btn = (name) => page.getByRole('button', { name, exact: true }).first().click()
const shot = async (name) => {
  await page.waitForTimeout(360)
  await page.screenshot({ path: '/tmp/hiyo-' + name + '.png' })
}
const state = () =>
  page.evaluate(() => {
    const read = () => JSON.parse(localStorage.getItem('hiyori.v1'))
    return navigator.locks ? navigator.locks.request('hiyori.v1', read) : read()
  })
const ensure = async (s) => page.locator(s).first().waitFor()
const close = async () => {
  await btn('关闭')
  await page.locator('dialog').waitFor({ state: 'detached' })
}
try {
  await page.goto(process.env.SITE || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await click('.speaker')
  await click('.glyph')
  await shot('card')
  await btn('隐藏提示')
  await btn('显示提示')
  await btn('录音跟读')
  await page.getByText('停止录音').waitFor()
  await page.waitForTimeout(550)
  await btn('停止录音')
  await btn('听自己')
  await page.waitForFunction(() => document.querySelector('.recorder audio')?.currentTime > 0)
  await btn('描一描')
  await ensure('canvas')
  const box = await page.locator('canvas').boundingBox()
  await page.mouse.move(box.x + 30, box.y + 30)
  await page.mouse.down()
  await page.mouse.move(box.x + 100, box.y + 80, { steps: 5 })
  await page.mouse.up()
  const pixels = () =>
    page
      .locator('canvas')
      .evaluate((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean))
  assert.ok(await pixels())
  await btn('重写')
  assert.ok(!(await pixels()))
  await close()
  await btn('开始学习')
  for (let i = 0; i < 4; i++) await btn('下一个')
  await btn('进入练习')
  for (let i = 0; i < 5; i++) {
    await ensure('.answers button')
    for (let b = 0; b < 3; b++) {
      await page.locator('.answers button').nth(b).click()
      if (await page.locator('.feedback .primary').count()) break
    }
    await btn('继续')
  }
  await page.locator('dialog input').fill('ai')
  await btn('检查答案')
  await btn('继续')
  await ensure('.result')
  await btn('完成')
  assert.equal((await state()).lesson, 1)
  await click('.scenes button')
  await shot('scene')
  for (let n = 0; n < 3; n++) {
    for (const p of scenes[0].turns[n * 2 + 1].parts)
      await page.locator('.chunks').getByText(p, { exact: true }).click()
    await click('.conversation .primary')
  }
  await btn('完成')
  assert.ok((await state()).done.includes('scene0'))
  await text('分级课程')
  await shot('path')
  for (const l of levels) {
    await page.locator('.levels').getByText(l, { exact: true }).click()
    await click('.test-start .btn')
    await btn('开始考试')
    await ensure('.exam-body')
    const qs = (await state()).drafts[l].paper
    for (let i = 0; i < 16; i++) {
      const q = qs[i]
      if (q.input) await page.locator('.exam-body input').fill(q.answer)
      else
        await page
          .locator('.answers button')
          .nth(
            l === 'N4'
              ? (q.choices.indexOf(q.answer) + 1) % q.choices.length
              : q.choices.indexOf(q.answer),
          )
          .click()
      if (l === '零基础' && i === 6) {
        await close()
        await page.reload()
        await click('.test-start .btn')
        await btn('继续考试')
        await ensure('.marked')
      }
      if (l === 'N2' && i === 9) await shot('exam')
      await click('dialog .bottom .primary')
    }
    await ensure('.report')
    const scores = (await state()).scores[l]
    assert.equal(scores.best, l === 'N4' ? 0 : 16)
    assert.equal(scores.passed, l !== 'N4')
    await close()
    console.log(l, 'exam complete', scores.best)
  }
  await text('词句本')
  await click('.entry .icon')
  await text('我的收藏')
  assert.equal(await page.locator('.entry').count(), 1)
  await page.setViewportSize({ width: 375, height: 812 })
  for (const [i, name] of [
    '今日学习',
    '分级课程',
    '五十音图',
    '词句本',
    '情景对话',
    '复习中心',
  ].entries()) {
    await page.locator('nav a').nth(i).click()
    await shot('mob' + i)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      name + ' overflow',
    )
  }
  await page.locator('nav a').nth(1).click()
  await page.locator('.levels').getByText('N5', { exact: true }).click()
  await text('语法')
  await click('.unit')
  await shot('grammar')
  await close()
  await text('听力')
  await click('.unit')
  await shot('passage')
  await click('.big-audio')
  await page.waitForTimeout(500)
  await close()
  console.log('errors:', errors)
  assert.equal(errors.length, 0)
} catch (e) {
  await shot('failure')
  console.log(errors)
  throw e
} finally {
  await browser.close()
}
