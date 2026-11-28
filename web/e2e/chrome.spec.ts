import { expect, test } from '@playwright/test'
import { findOverflow } from './helpers/overflow'

// 359/360 straddle the "hide Work" breakpoint, 1023/1024 the rail's list/bar switch.
const WIDTHS = [320, 359, 360, 375, 1023, 1024, 1440]

for (const width of WIDTHS) {
  test(`chrome layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await expect(page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0) // loader has exited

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
