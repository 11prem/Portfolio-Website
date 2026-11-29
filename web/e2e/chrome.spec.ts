import { expect, test } from '@playwright/test'
import { findOverflow } from './helpers/overflow'
import { loaded } from './helpers/ready'

// 359/360 straddle the "hide Work" breakpoint, 1023/1024 the rail's list/bar switch.
const WIDTHS = [320, 359, 360, 375, 1023, 1024, 1440]

for (const width of WIDTHS) {
  test(`chrome layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await loaded(page)

    // Nav: one line, every target at least 44px tall. Role queries skip display:none, so only visible links count.
    const header = page.getByRole('banner')
    const boxes = await header
      .getByRole('link')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ top, height }) => ({ top, height })))
    expect(boxes.length).toBeGreaterThanOrEqual(4)
    const tops = boxes.map((b) => b.top)
    expect(Math.max(...tops) - Math.min(...tops), 'nav links share one line').toBeLessThanOrEqual(2)
    for (const { height } of boxes) expect(height, 'nav link is a 44px target').toBeGreaterThanOrEqual(44)

    // "Work" goes below 360px.
    await expect(header.getByRole('link', { name: 'Work' })).toHaveCount(width < 360 ? 0 : 1)

    // Exactly one of the rail list and the rail bar is displayed.
    const list = page.locator('nav[aria-label="Chapters"]')
    const bar = page.locator('[role="progressbar"][aria-label="Chapter progress"]')
    const desktop = width >= 1024
    expect(await list.isVisible(), 'rail list displayed').toBe(desktop)
    expect(await bar.isVisible(), 'rail bar displayed').toBe(!desktop)

    // Keyboard: the hidden one can't be tabbed to. Tab through everything once and record where focus lands.
    const railLinks = new Set<string>()
    let barFocused = false
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      const where = await page.evaluate(() => {
        const el = document.activeElement
        if (el?.closest('[aria-label="Chapter progress"]')) return { bar: true, text: '' }
        if (el?.closest('nav[aria-label="Chapters"]')) return { bar: false, text: el.textContent ?? '' }
        return { bar: false, text: '' }
      })
      barFocused ||= where.bar
      if (where.text) railLinks.add(where.text)
    }
    expect(barFocused, 'the progress bar is never a tab stop').toBe(false)
    expect(railLinks.size, desktop ? 'all nine rail links are tabbable' : 'hidden rail list is not tabbable').toBe(
      desktop ? 9 : 0,
    )

    expect(await findOverflow(page), 'nothing wider than the viewport').toEqual([])
  })
}

test('the nav links step aside on scroll down, return on scroll up, and always show for keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await loaded(page)
  const links = page.locator('header nav')
  await expect(links).toHaveCSS('opacity', '1')
  await page.mouse.wheel(0, 700)
  await expect(links).toHaveCSS('opacity', '0')
  await expect(page.locator('header .nav__mark')).toBeVisible() // the wordmark stays
  expect(await page.locator('header nav a').first().evaluate((a) => getComputedStyle(a).pointerEvents)).toBe('none')
  await page.mouse.wheel(0, -200)
  await expect(links).toHaveCSS('opacity', '1')
  await page.mouse.wheel(0, 700)
  await expect(links).toHaveCSS('opacity', '0')
  await page.locator('header nav a').first().focus() // a keyboard user lands on a link: the bar is back
  await expect(links).toHaveCSS('opacity', '1')
})

test('at 1440 nothing in a chapter runs into the rail', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await loaded(page)
  const { rail, rights } = await page.evaluate(() => {
    const rail = document.querySelector('.rail')!.getBoundingClientRect()
    const railLeft = [...document.querySelectorAll('.rail__link')].reduce((m, a) => Math.min(m, a.getBoundingClientRect().left), Infinity)
    const sels = ['.contact__email', '.earlier .rows', '#agents .card__body', '#uomi .card__body', '#meetassist .card__body', '.intro__meta']
    return { rail: { width: rail.width, left: railLeft }, rights: sels.map((s) => [s, document.querySelector(s)!.getBoundingClientRect().right] as const) }
  })
  expect(rail.width, 'the rail is exactly the token it is reserved by').toBeCloseTo(7.5 * 16, 0)
  for (const [sel, right] of rights) expect(right, `${sel} ends clear of the rail labels`).toBeLessThanOrEqual(rail.left - 16)
})
