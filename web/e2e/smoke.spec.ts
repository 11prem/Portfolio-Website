import { expect, test } from '@playwright/test'
import { findOverflow } from './helpers/overflow'

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)

    const offenders = await findOverflow(page)
    const list = offenders
      .slice(0, 5)
      .map((o) => `${o.selector} right=${o.right}`)
      .join('; ')
    expect(offenders, `elements wider than the viewport: ${list}`).toEqual([])
  })
}

test('overflow guard detects a wide element', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.evaluate(() => {
    const el = document.createElement('div')
    el.id = 'wide'
    el.style.cssText = 'width:2000px;height:10px'
    document.body.append(el)
  })
  expect((await findOverflow(page)).length).toBeGreaterThanOrEqual(1)

  await page.locator('#wide').evaluate((el) => el.setAttribute('data-allow-bleed', ''))
  expect(await findOverflow(page)).toEqual([])
})
