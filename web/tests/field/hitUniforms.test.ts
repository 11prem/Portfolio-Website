import { describe, expect, it } from 'vitest'
import { hitUniforms } from '../../src/field/FieldPoints'

// Three anchors: (0,0,0), (1,2,3), (4,5,6).
const shape = Float32Array.from([0, 0, 0, 1, 2, 3, 4, 5, 6])

describe('hitUniforms', () => {
  it('reads each hit position from its anchor and scales strength to the best score', () => {
    const { positions, strengths } = hitUniforms(shape, [
      { index: 1, score: 0.8 },
      { index: 2, score: 0.4 },
    ])
    expect(positions).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ])
    expect(strengths).toEqual([1, 0.5])
  })

  it('keeps every hit visible: strength never drops below 0.5', () => {
    const { strengths } = hitUniforms(shape, [
      { index: 0, score: 0.9 },
      { index: 1, score: 0.1 },
    ])
    expect(strengths).toEqual([1, 0.5])
  })

  it('is empty with no hits, no shape, or only out-of-range indices', () => {
    expect(hitUniforms(shape, []).positions).toEqual([])
    expect(hitUniforms(undefined, [{ index: 0, score: 1 }]).positions).toEqual([])
    expect(hitUniforms(shape, [{ index: 3, score: 1 }, { index: -1, score: 1 }]).positions).toEqual([])
  })

  it('caps the loop at 8 hits, best first', () => {
    const big = new Float32Array(30)
    const hits = Array.from({ length: 10 }, (_, i) => ({ index: i, score: 1 - i / 20 }))
    const { positions, strengths } = hitUniforms(big, hits)
    expect(positions).toHaveLength(8)
    expect(strengths[0]).toBe(1)
  })
})
