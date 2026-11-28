import type { Page } from '@playwright/test'

export type Overflow = { selector: string; left: number; right: number }

// html/body use overflow-x: clip, so scrollWidth can't see overflow; measure each element instead.
// Opt out a deliberate full-bleed subtree with the data-allow-bleed attribute.
export async function findOverflow(page: Page): Promise<Overflow[]> {
  return page.evaluate(() => {
    const width = window.innerWidth
    const found: { selector: string; left: number; right: number }[] = []
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('[data-allow-bleed]')) continue
      if (getComputedStyle(el).display === 'none') continue
      const { left, right, width: w, height: h } = el.getBoundingClientRect()
      if (w === 0 || h === 0) continue
      if (right > width + 0.5 || left < -0.5) {
        const cls = (el.getAttribute('class') ?? '').trim().split(/\s+/).filter(Boolean)
        found.push({ selector: [el.localName, ...cls].join('.'), left, right })
      }
    }
    return found
  })
}
