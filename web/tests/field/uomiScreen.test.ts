import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import { buildChapterShapes } from '../../src/field/chapterShapes'
import { layoutFor, SCREEN_ASPECT, uomiScreen, type View } from '../../src/field/layout'

const px = (view: View, world: number) => world * layoutFor(view).ppu
const WIDE_VIEWS: View[] = [
  { width: 1024, height: 768 },
  { width: 1100, height: 800 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]

describe('uomiScreen', () => {
  it('has the recording\'s own ratio everywhere', () => {
    for (const view of [...WIDE_VIEWS, { width: 375, height: 812 }]) {
      for (const wide of [true, false]) {
        const b = uomiScreen(view, { wide, textTop: 400 })
        expect(b.w / b.h).toBeCloseTo(SCREEN_ASPECT, 6)
        expect(b.r / b.w).toBeCloseTo(0.065, 6)
      }
    }
  })

  it('wide: 70-78% of the height, centred in the free column, clear of the text and the rail', () => {
    for (const view of WIDE_VIEWS) {
      const b = uomiScreen(view, { wide: true })
      const [h, w, cx] = [px(view, b.h), px(view, b.w), view.width / 2 + px(view, b.x)]
      expect(h / view.height).toBeGreaterThanOrEqual(0.7)
      expect(h / view.height).toBeLessThanOrEqual(0.78)
      expect(b.y).toBeCloseTo(0, 9)
      expect(cx + w / 2).toBeLessThan(view.width * 0.5) // the text column starts past the middle at every desktop width
      expect(cx - w / 2).toBeGreaterThan(view.width * 0.04) // and the left margin stays
    }
  })

  it('narrow: centred, at most 60% of the width, between the nav and the text', () => {
    const view = { width: 375, height: 812 }
    for (const textTop of [300, 460, 600]) {
      const b = uomiScreen(view, { wide: false, textTop })
      const [h, w] = [px(view, b.h), px(view, b.w)]
      const top = view.height / 2 - px(view, b.y) - h / 2
      expect(b.x).toBeCloseTo(0, 9)
      expect(w).toBeLessThanOrEqual(0.6 * view.width + 1e-6)
      expect(top).toBeGreaterThanOrEqual(60 - 1e-6)
      expect(top + h).toBeLessThanOrEqual(textTop)
    }
  })

  it('the field builds its dotted plane from the same box', () => {
    for (const view of [WIDE_VIEWS[0], WIDE_VIEWS[3], { width: 375, height: 812 }]) {
      const screen = uomiScreen(view, { wide: view.width >= 1024, textTop: 460 })
      const s = buildChapterShapes(8_000, content, undefined, { view, screen }).uomi
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
      for (let i = 0; i < s.length; i += 3) {
        x0 = Math.min(x0, s[i])
        x1 = Math.max(x1, s[i])
        y0 = Math.min(y0, s[i + 1])
        y1 = Math.max(y1, s[i + 1])
      }
      const tol = 0.08 * layoutFor(view).spread * 2 // a dot pitch or two
      expect(x1 - x0).toBeCloseTo(screen.w, 0)
      expect(Math.abs(x0 - (screen.x - screen.w / 2))).toBeLessThan(tol)
      expect(Math.abs(x1 - (screen.x + screen.w / 2))).toBeLessThan(tol)
      expect(Math.abs(y0 - (screen.y - screen.h / 2))).toBeLessThan(tol)
      expect(Math.abs(y1 - (screen.y + screen.h / 2))).toBeLessThan(tol)
    }
  })
})
