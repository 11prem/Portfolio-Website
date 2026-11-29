import { expect, test, type Locator, type Page } from '@playwright/test'
import { loaded } from './helpers/ready'

const SIZES = [
  { width: 1440, height: 900 },
  { width: 375, height: 812 },
]

const toBand = (page: Page) =>
  page.evaluate(() => {
    const band = document.querySelector('.reel-band')!
    scrollTo(0, Math.round(scrollY + band.getBoundingClientRect().top - 40))
  })

/** The dialog sits over every piece of chrome: the page behind is inert, and the topmost thing at each chrome element's centre is the dialog's. */
async function expectCoversChrome(page: Page) {
  await expect(page.getByRole('dialog', { name: 'Showreel' })).toBeVisible()
  const covered = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]')!
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect()
      return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    }
    const close = document.querySelector('.reel__close')!
    return {
      inert: document.getElementById('root')!.hasAttribute('inert'),
      closeOnTop: centre(close) === close,
      closeBox: (({ width, height }) => ({ width, height }))(close.getBoundingClientRect()),
      chrome: ['header .nav__mark', 'header nav a', '.rail__link', '.clock', '.rail-bar'].flatMap((sel) =>
        [...document.querySelectorAll(sel)].map((el) => ({ sel, inDialog: dialog.contains(centre(el)) })),
      ),
    }
  })
  expect(covered.inert, 'the app root is inert while the dialog is open').toBe(true)
  expect(covered.closeOnTop, 'Close is the topmost element at its own centre').toBe(true)
  expect(covered.closeBox.height).toBeGreaterThanOrEqual(44)
  expect(covered.closeBox.width).toBeGreaterThanOrEqual(44)
  expect(covered.chrome.length).toBeGreaterThan(3)
  for (const c of covered.chrome) expect(c.inDialog, `${c.sel} is under the dialog`).toBe(true)
}

async function closeAndCheck(page: Page, opener: Locator) {
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => document.getElementById('root')!.hasAttribute('inert'))).toBe(false)
  await expect(opener).toBeFocused()
}

for (const { width, height } of SIZES) {
  test(`the reel dialog covers all chrome, from the intro and from the band, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await loaded(page)

    const play = page.getByRole('button', { name: /play reel/i })
    await play.click()
    await expectCoversChrome(page)
    await closeAndCheck(page, play)

    await toBand(page)
    const watch = page.getByRole('button', { name: /watch full screen/i })
    await watch.click()
    await expectCoversChrome(page)
    await closeAndCheck(page, watch)
  })
}

test('the reel follows the screen: portrait cut on a phone, landscape cut on a desktop, live on rotation', async ({ page }) => {
  const cutOf = (sel: string) => page.locator(`${sel} source[type="video/webm"]`).getAttribute('src')
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await loaded(page)
  expect(await cutOf('.reel-band video')).toBe('/video/reel-9x16.webm')
  await page.setViewportSize({ width: 812, height: 375 })
  await expect.poll(() => cutOf('.reel-band video')).toBe('/video/reel-16x9.webm')
  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(() => cutOf('.reel-band video')).toBe('/video/reel-9x16.webm')
  await page.getByRole('button', { name: /play reel/i }).click()
  expect(await cutOf('.reel video')).toBe('/video/reel-9x16.webm')
})

test('the band shows its whole frame with a label row, and the rail steps aside while it is on screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await loaded(page)
  const rail = page.locator('nav[aria-label="Chapters"]')
  await expect(rail).toHaveCSS('opacity', '1')
  await toBand(page)
  const row = page.locator('.reel-band__row')
  await expect(row).toContainText('Showreel')
  await expect(row).toContainText('0:38')
  await expect(page.getByRole('button', { name: /watch full screen/i })).toBeVisible()
  await expect(rail).toHaveCSS('opacity', '0')
  const fit = await page.locator('.reel-band video').evaluate((v) => getComputedStyle(v).objectFit)
  expect(fit, 'the loop is never cropped').toBe('contain')
  await page.evaluate(() => scrollTo(0, 0))
  await expect(rail).toHaveCSS('opacity', '1')
})
