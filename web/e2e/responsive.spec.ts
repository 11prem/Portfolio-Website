import { expect, test, type Page } from '@playwright/test'
import { findOverflow } from './helpers/overflow'
import { loaded } from './helpers/ready'

// The nav widths around its breakpoints are swept by chrome.spec; this is the page itself, plus the open panel.
const VIEWPORTS = [
  { label: '320px', width: 320, height: 640 },
  { label: '375px', width: 375, height: 812 },
  { label: '768px', width: 768, height: 1024 },
  { label: '1440px', width: 1440, height: 900 },
]

async function expectNoOverflow(page: Page, message: string) {
  await expect.poll(() => findOverflow(page), { message }).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
}

async function checkPageAndPanel(page: Page) {
  await page.goto('/')
  await loaded(page)
  await expectNoOverflow(page, 'page: nothing wider than the viewport')

  await page.evaluate(() => (location.hash = '#project=uomi')) // the longest panel: video, stack, links
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'UOMi' })).toBeVisible()
  await expectNoOverflow(page, 'panel: nothing wider than the viewport once the sheet lands')
}

for (const { label, width, height } of VIEWPORTS) {
  test(`no horizontal scroll at ${label}, page and open panel`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await checkPageAndPanel(page)
  })
}

// 200% browser zoom on a 1440x900 window is a 720x450 CSS viewport at twice the pixel density.
test.describe('200% zoom', () => {
  test.use({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 })
  test('no horizontal scroll at 200% zoom, page and open panel', async ({ page }) => {
    await checkPageAndPanel(page)
  })
})
