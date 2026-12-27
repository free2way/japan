import { chromium } from 'playwright'
const browser = await chromium.launch()
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('pageerror', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.log('err', m.text())
})
for (const width of [1440, 1280, 960, 768, 390]) {
  await page.setViewportSize({ width, height: width < 500 ? 850 : 1000 })
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(550)
  await page.screenshot({ path: '/tmp/hiyo-' + width + '.png', fullPage: true })
  console.log(width, await page.title())
}
await browser.close()
