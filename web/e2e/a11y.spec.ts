import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { loaded } from './helpers/ready'

async function seriousViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.impact} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
}

test('axe: no serious or critical violations on the full page, loader done', async ({ page }) => {
  await page.goto('/')
  await loaded(page)
  expect(await seriousViolations(page)).toEqual([])
})

test('axe: no serious or critical violations with a project panel open', async ({ page }) => {
  await page.goto('/#project=uomi')
  await loaded(page)
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: 'UOMi' })).toBeVisible()
  await expect(sheet).toHaveCSS('transform', /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/) // slide-in finished: contrast is measured in place
  await expect(page.locator('.panel__scrim')).toHaveCSS('opacity', '1')
  expect(await seriousViolations(page)).toEqual([])
})

const INTERACTIVE = 'a[href], button, input, select, textarea, summary, video[controls], [tabindex]:not([tabindex="-1"])'

type Win = { __expected: HTMLElement[] }

for (const [width, height] of [[1440, 900], [375, 812]]) {
  test(`keyboard: every interactive element is a tab stop with a visible focus indicator at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await loaded(page)

    // What should be tabbable now: displayed, not hidden, inert or disabled. Then Tab through the page once.
    const total = await page.evaluate((selector) => {
      const shown = (el: HTMLElement) =>
        !el.closest('[hidden], [inert], [aria-hidden="true"]') &&
        !(el as HTMLButtonElement).disabled &&
        getComputedStyle(el).visibility !== 'hidden' &&
        el.getClientRects().length > 0
      const els = [...document.querySelectorAll<HTMLElement>(selector)].filter(shown)
      ;(window as unknown as Win).__expected = els
      return els.length
    }, INTERACTIVE)
    expect(total, 'the page has interactive elements').toBeGreaterThan(10)

    const reached = new Map<number, boolean>() // element index -> a focus indicator was drawn while it had focus
    for (let i = 0; i < total + 3; i++) {
      await page.keyboard.press('Tab')
      const hit = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el) return null
        const cs = getComputedStyle(el)
        const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'
        return { index: (window as unknown as Win).__expected.indexOf(el), ring }
      })
      if (hit && hit.index >= 0) reached.set(hit.index, hit.ring)
    }

    const describe = (idx: number[]) =>
      page.evaluate((list) => list.map((i) => (window as unknown as Win).__expected[i].outerHTML.slice(0, 90)), idx)
    const missed = Array.from({ length: total }, (_, i) => i).filter((i) => !reached.has(i))
    expect(await describe(missed), 'interactive elements Tab never reached').toEqual([])
    expect(await describe([...reached].filter(([, ring]) => !ring).map(([i]) => i)), 'tab stops with no visible focus indicator').toEqual([])
  })
}
