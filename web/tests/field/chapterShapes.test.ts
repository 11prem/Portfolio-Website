import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import { buildChapterShapes, layoutFor } from '../../src/field/chapterShapes'
import { BOX } from '../../src/field/shapes/util'
import type { ChapterId } from '../../src/state/progress'

const IDS: ChapterId[] = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']
const N = 5_000
const DESKTOP = { width: 1440, height: 900 }
const PHONE = { width: 375, height: 812 }

// Two bands: a big block (the wordmark) and a thin bar beneath it (the subline).
const fakeSampler = (): [number, number][] => {
  const pts: [number, number][] = []
  for (let y = 0; y < 100; y++) for (let x = 0; x < 400; x++) pts.push([x, y])
  for (let y = 130; y < 160; y++) for (let x = 50; x < 350; x++) pts.push([x, y])
  return pts
}

const extent = (s: Float32Array, axis: number) => {
  let [lo, hi] = [Infinity, -Infinity]
  for (let i = axis; i < s.length; i += 3) {
    lo = Math.min(lo, s[i])
    hi = Math.max(hi, s[i])
  }
  return [lo, hi]
}

describe('buildChapterShapes', () => {
  it('builds one shape per chapter, each n*3 long, finite and inside the visible layout', () => {
    for (const view of [DESKTOP, PHONE]) {
      const { portrait, layoutWidth, halfH } = layoutFor(view)
      const lim = [layoutWidth / 2, portrait ? halfH : BOX[1], BOX[2]]
      const shapes = buildChapterShapes(N, content, undefined, { view, sampler: fakeSampler })
      expect(Object.keys(shapes).sort()).toEqual([...IDS].sort())
      for (const id of IDS) {
        const s = shapes[id]
        expect(s.length, id).toBe(N * 3)
        for (let i = 0; i < s.length; i++) {
          if (!Number.isFinite(s[i]) || Math.abs(s[i]) > lim[i % 3] + 1e-6) throw new Error(`${id}[${i}] = ${s[i]}`)
        }
      }
    }
  })

  it('lifts portrait project shapes into the upper half, clear of the chapter text below', () => {
    const shapes = buildChapterShapes(N, content, undefined, { view: PHONE, sampler: fakeSampler })
    for (const id of ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration'] as const) {
      const [lo, hi] = extent(shapes[id], 1)
      expect((lo + hi) / 2, id).toBeGreaterThan(3)
    }
  })

  it('is deterministic without a corpus (search anchors seeded from passage ids)', () => {
    const a = buildChapterShapes(N, content, undefined, { sampler: fakeSampler })
    const b = buildChapterShapes(N, content, undefined, { sampler: fakeSampler })
    for (const id of IDS) expect(a[id]).toEqual(b[id])
  })

  it('positions search anchors from the corpus when one is given', () => {
    const corpus = content.passages.map((p, i) => ({ id: p.id, pos: [Math.cos(i), Math.sin(i), (i % 5) / 5] as [number, number, number] }))
    const a = buildChapterShapes(N, content, undefined, { sampler: fakeSampler })
    const b = buildChapterShapes(N, content, corpus, { sampler: fakeSampler })
    expect(b.search).not.toEqual(a.search)
    expect(b.agents).toEqual(a.agents)
  })

  it('keeps every portrait shape inside the narrow layout width', () => {
    const { layoutWidth } = layoutFor(PHONE)
    const shapes = buildChapterShapes(N, content, undefined, { view: PHONE, sampler: fakeSampler })
    for (const id of IDS) {
      const [lo, hi] = extent(shapes[id], 0)
      expect(lo, id).toBeGreaterThanOrEqual(-layoutWidth / 2 - 1e-6)
      expect(hi, id).toBeLessThanOrEqual(layoutWidth / 2 + 1e-6)
    }
  })

  it('picks the spread from the viewport, not the point count: a degraded desktop keeps the subline', () => {
    const aspect = (view: { width: number; height: number }) => {
      const s = buildChapterShapes(60_000, content, undefined, { view, sampler: fakeSampler }).intro
      const [x0, x1] = extent(s, 0)
      const [y0, y1] = extent(s, 1)
      return (y1 - y0) / (x1 - x0)
    }
    expect(aspect(DESKTOP)).toBeGreaterThan(0.35) // block + subline
    expect(aspect(PHONE)).toBeLessThan(0.3) // block only
  })
})

describe('layoutFor', () => {
  it('uses the wide 16-unit layout at desktop sizes whatever the point count', () => {
    expect(layoutFor(DESKTOP)).toMatchObject({ portrait: false, layoutWidth: 16, spread: 1 })
    expect(layoutFor({ width: 1024, height: 768 })).toMatchObject({ portrait: false, layoutWidth: 16 })
  })

  it('uses a narrower portrait layout with a coarser dot pitch on phones', () => {
    const phone = layoutFor(PHONE)
    expect(phone.portrait).toBe(true)
    expect(phone.layoutWidth).toBe(9)
    expect(phone.spread).toBeGreaterThan(1.5)
    expect(phone.spread).toBeLessThanOrEqual(2.8)
    expect(layoutFor({ width: 320, height: 640 }).spread).toBeGreaterThan(phone.spread)
  })
})

describe('grid chapters keep their crosses out of the text', () => {
  const xs = (s: Float32Array) => Array.from({ length: s.length / 3 }, (_, i) => s[i * 3])
  const span = (id: 'earlier' | 'about', view: { width: number; height: number }) => {
    const s = buildChapterShapes(N, content, undefined, { view, sampler: fakeSampler })[id]
    return [Math.min(...xs(s)), Math.max(...xs(s))]
  }

  it('on a wide screen: only the column between the title and the rows, and between the bio and the portrait', () => {
    const { ppu } = layoutFor(DESKTOP)
    const px = (x: number) => DESKTOP.width / 2 + x * ppu // world x -> px across the viewport
    const [elo, ehi] = span('earlier', DESKTOP)
    expect(px(elo)).toBeGreaterThanOrEqual(DESKTOP.width * 0.22 - 5)
    expect(px(ehi)).toBeLessThanOrEqual(DESKTOP.width * 0.37 + 5)
    const [alo, ahi] = span('about', DESKTOP)
    expect(px(alo)).toBeGreaterThanOrEqual(DESKTOP.width * 0.49 - 5)
    expect(px(ahi)).toBeLessThanOrEqual(DESKTOP.width * 0.58 + 5)
  })

  it('on a phone there is no free column, so the grid keeps its full width (the text halo covers it)', () => {
    const [lo, hi] = span('about', PHONE)
    expect(hi - lo).toBeGreaterThan(4)
  })
})
