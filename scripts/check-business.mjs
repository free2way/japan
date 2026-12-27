import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { businessScenes } from '../src/business.js'
import { idOf } from '../src/memory.js'

const browser = await chromium.launch()
const site = process.env.SITE || 'http://127.0.0.1:5173/'
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 920 } })
  page.setDefaultTimeout(12000)
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const snap = async (name) => {
    if (!process.env.SHOTS) return
    await page.waitForTimeout(350)
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
  }
  const fits = async (label) => {
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('dialog')].every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
      label,
    )
  }
  await page.goto(site)
  await button('IT 商务').click()
  await page.waitForURL('**/#scenes/it')
  await page.reload()
  await page.locator('.scenes button').last().waitFor()
  assert.equal(await page.locator('.scenes button').count(), 6)
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.scene-img img')].every((img) => img.naturalWidth > 0),
  )
  await snap('catalog')
  await button('日常生活').click()
  await page.getByText('咖啡店点单', { exact: true }).waitFor()
  await button('IT 商务').click()
  for (const scene of businessScenes) {
    if (scene.id === 8) await page.setViewportSize({ width: 375, height: 812 })
    if (scene.id === 10) await page.setViewportSize({ width: 320, height: 720 })
    await page.getByText(scene.name, { exact: true }).click()
    for (let i = 0; i < 3; i++) {
      const reply = scene.turns[2 * i + 1]
      await page
        .locator('.chat')
        .getByText(scene.turns[2 * i].j, { exact: true })
        .waitFor()
      if (scene.id === 6 && i === 0) await button('提示').click()
      if (scene.id === 8 && i === 1) await snap('phone')
      await fits(scene.name)
      for (const chunk of reply.parts)
        await page.locator('.chunks').getByText(chunk, { exact: true }).click()
      await page.getByText(reply.tip, { exact: true }).waitFor()
      if (scene.id === 8 && i === 1) {
        await button('收藏' + reply.j).click()
        await button('慢速播放' + reply.j).click()
        await snap('phone-tip')
      }
      await fits(scene.name + ' reply ' + i)
      await button(i === 2 ? '完成对话' : '下一轮').click()
    }
    await page.locator('.result').waitFor()
    if (scene.id === 6) {
      await page.locator('.replay button').click()
      await page.locator('.replay').getByText('停止播放').click()
    }
    await button('完成').click()
    console.log(scene.name, 'passed')
  }
  await page.reload()
  await page.getByText('已完成 6 / 6').waitFor()
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('hiyori.v1')))
  assert.equal(Object.keys(profile.memory).length, 18)
  assert.equal(profile.memory[idOf(businessScenes[0].turns[1])].stage, 0)
  assert.deepEqual(profile.saved, [idOf(businessScenes[2].turns[3])])
  await button('商务句库').click()
  await page.getByText('共 36 条').waitFor()
  await page.locator('.search input').fill('需求澄清会')
  assert.equal(await page.locator('.entry').count(), 6)
  await fits('library')
  await button('随机练习').click()
  await page.locator('.answers button').first().waitFor()
  await button('关闭').click()
  await button('我的收藏').click()
  await page.locator('.entry').getByText(businessScenes[2].turns[3].j, { exact: true }).click()
  await page.locator('.usage-tip').waitFor()
  await fits('saved')
  assert.deepEqual(errors, [])
  console.log('Replays, categories, bookmarks, review, progress and library passed.')
} finally {
  await browser.close()
}
