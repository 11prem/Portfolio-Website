import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import raw from '../../src/search/corpus.json'
import type { Corpus } from '../../src/search/search'

const corpus = raw as unknown as Corpus

// Empty until `npm run corpus` has run somewhere that can reach the Hugging Face Hub. The checks below then guard
// the committed file: stale after a passage edit, or the wrong size for the budget, fails here.
describe.skipIf(corpus.items.length === 0)('corpus.json', () => {
  it('has one item per passage, in passage order, with the same text', () => {
    expect(corpus.items.map((i) => [i.id, i.target, i.text])).toEqual(content.passages.map((p) => [p.id, p.target, p.text]))
  })

  it('holds unit-length 384-d vectors and a finite 3-D position for every item', () => {
    expect(corpus.dim).toBe(384)
    for (const i of corpus.items) {
      expect(i.vec).toHaveLength(384)
      expect(Math.hypot(...i.vec)).toBeCloseTo(1, 2)
      expect(i.pos).toHaveLength(3)
      expect(i.pos.every(Number.isFinite)).toBe(true)
    }
  })

  it('stays under 400 KB', () => {
    expect(statSync(new URL('../../src/search/corpus.json', import.meta.url)).size).toBeLessThan(400 * 1024)
  })
})
