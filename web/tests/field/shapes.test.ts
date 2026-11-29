import { describe, expect, it } from 'vitest'
import { noiseShape } from '../../src/field/shapes/noise'
import { wordmarkShape } from '../../src/field/shapes/wordmark'
import { graphShape } from '../../src/field/shapes/graph'
import { waveformShape } from '../../src/field/shapes/waveform'
import { cloudShape } from '../../src/field/shapes/cloud'
import { screenShape } from '../../src/field/shapes/screen'
import { latticeShape } from '../../src/field/shapes/lattice'
import { horizonShape } from '../../src/field/shapes/horizon'
import { gridShape } from '../../src/field/shapes/grid'
import type { Shape } from '../../src/field/shapes/util'

const N = 10_000
const NODES = [
  { id: 'input', x: -6, y: 0 },
  { id: 'generator', x: -2.5, y: 1.5 },
  { id: 'validator', x: 1, y: 1.5 },
  { id: 'reviewer', x: 4, y: 0 },
  { id: 'memory', x: -1, y: -2.5 },
  { id: 'output', x: 6.5, y: 0 },
]
const EDGES: [string, string][] = [
  ['input', 'generator'],
  ['generator', 'validator'],
  ['validator', 'generator'],
  ['validator', 'reviewer'],
  ['reviewer', 'output'],
  ['memory', 'generator'],
]
const ANCHORS: [number, number, number][] = [
  [-3, 1, 0.5],
  [2, -1.5, -1],
  [10, 4, 2],
  [0, 0, 0],
]
// Stand-in for the canvas rasteriser jsdom lacks: a filled 400x100 "glyph" block plus a 300x30 subtitle bar.
const fakeSampler = (): [number, number][] => {
  const pts: [number, number][] = []
  for (let y = 0; y < 100; y++) for (let x = 0; x < 400; x++) pts.push([x, y])
  for (let y = 130; y < 160; y++) for (let x = 50; x < 350; x++) pts.push([x, y])
  return pts
}
const wave = Float32Array.from({ length: 256 }, (_, i) => Math.sin(i / 9) * Math.exp(-(((i - 128) / 70) ** 2)))

const generators: Record<string, () => Shape> = {
  noise: () => noiseShape(N, 7),
  wordmark: () => wordmarkShape(N, ['PREM B', 'AI ENGINEER'], 'Host Grotesk Variable', fakeSampler),
  graph: () => graphShape(N, NODES, EDGES),
  waveform: () => waveformShape(N, wave),
  cloud: () => cloudShape(N, ANCHORS),
  screen: () => screenShape(N, 3.6, 7.8, 0.45),
  lattice: () => latticeShape(N, 12, 7),
  horizon: () => horizonShape(N),
  grid: () => gridShape(N, 0.6),
}

describe.each(Object.entries(generators))('%s', (_, make) => {
  it('returns n*3 finite coordinates inside the box', () => {
    const s = make()
    expect(s).toBeInstanceOf(Float32Array)
    expect(s.length).toBe(N * 3)
    let bad = 0
    for (let i = 0; i < N; i++) {
      const [x, y, z] = [s[i * 3], s[i * 3 + 1], s[i * 3 + 2]]
      const ok = Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)
      if (!ok || Math.abs(x) > 8 || Math.abs(y) > 4.5 || Math.abs(z) > 3) bad++
    }
    expect(bad).toBe(0)
  })
})

describe('cloudShape', () => {
  it('places the first anchors.length points exactly at the scaled anchors', () => {
    const s = cloudShape(N, ANCHORS)
    // Contract: anchors' bbox centre -> origin, uniform scale so the bbox fits half-extents (6.5, 3.8, 2.5).
    const lo = [0, 1, 2].map((k) => Math.min(...ANCHORS.map((a) => a[k])))
    const hi = [0, 1, 2].map((k) => Math.max(...ANCHORS.map((a) => a[k])))
    const half = [6.5, 3.8, 2.5]
    const scale = Math.min(...[0, 1, 2].map((k) => half[k] / ((hi[k] - lo[k]) / 2)))
    ANCHORS.slice(0, 3).forEach((a, i) => {
      for (let k = 0; k < 3; k++) {
        // Float32 storage: compare against the same value rounded to f32, absolute tolerance 1e-6
        const want = Math.fround((a[k] - (lo[k] + hi[k]) / 2) * scale)
        expect(Math.abs(s[i * 3 + k] - want)).toBeLessThanOrEqual(1e-6)
      }
    })
  })
})

describe('graphShape', () => {
  it('puts at least 30% of points within 0.4 of a node', () => {
    const s = graphShape(N, NODES, EDGES)
    let near = 0
    for (let i = 0; i < N; i++) {
      if (NODES.some((n) => Math.hypot(s[i * 3] - n.x, s[i * 3 + 1] - n.y) <= 0.4)) near++
    }
    expect(near / N).toBeGreaterThanOrEqual(0.3)
  })
})

describe('wordmarkShape', () => {
  it('fills the sampled glyph area evenly and keeps line order (wordmark above subtitle)', () => {
    const n = 250_000 // full density: finest dot pitch, so the ratio isn't dominated by lattice rounding
    const s = wordmarkShape(n, ['PREM B', 'AI ENGINEER'], 'Host Grotesk Variable', fakeSampler)
    const ys = Array.from({ length: n }, (_, i) => s[i * 3 + 1]).sort((a, b) => a - b)
    // the blank band between the two rows is the largest gap in y; split there
    let cut = 0
    for (let i = 1; i < n; i++) if (ys[i] - ys[i - 1] > ys[cut + 1] - ys[cut]) cut = i - 1
    const above = (n - cut - 1) / n
    // block area 40000 vs bar 9000 -> ~82% of points belong to the upper block
    expect(above).toBeGreaterThan(0.76)
    expect(above).toBeLessThan(0.88)
  })

  it('drops the subline on the light (narrow-screen) field, where small dotted type breaks up', () => {
    const span = (n: number) => {
      const s = wordmarkShape(n, ['PREM B', 'AI ENGINEER'], 'Host Grotesk Variable', fakeSampler)
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
      for (let i = 0; i < n; i++) {
        x0 = Math.min(x0, s[i * 3])
        x1 = Math.max(x1, s[i * 3])
        y0 = Math.min(y0, s[i * 3 + 1])
        y1 = Math.max(y1, s[i * 3 + 1])
      }
      return (y1 - y0) / (x1 - x0)
    }
    expect(span(250_000)).toBeGreaterThan(0.35) // block + subline: 160 / 400 source rows
    expect(span(60_000)).toBeLessThan(0.3) // block only: 100 / 400
  })

  it('never truncates single-line input, even with a blank row band inside it', () => {
    // one "line" whose glyphs leave rows 40-59 empty (think of a gap inside a single tall glyph)
    const holey = (): [number, number][] =>
      fakeSampler().filter(([, y]) => y < 100 && (y < 40 || y >= 60))
    const s = wordmarkShape(60_000, ['A'], 'x', holey)
    let [y0, y1] = [Infinity, -Infinity]
    for (let i = 0; i < 60_000; i++) {
      y0 = Math.min(y0, s[i * 3 + 1])
      y1 = Math.max(y1, s[i * 3 + 1])
    }
    expect(y1 - y0).toBeGreaterThan(3) // both bands kept: 100 rows at scale 0.036 ≈ 3.6 tall
  })

  it('is deterministic', () => {
    const a = wordmarkShape(500, ['A'], 'x', fakeSampler)
    const b = wordmarkShape(500, ['A'], 'x', fakeSampler)
    expect(Array.from(a)).toEqual(Array.from(b))
  })
})

describe('gridShape free range', () => {
  const xs = (s: Shape) => Array.from({ length: s.length / 3 }, (_, i) => s[i * 3])
  it('puts crosses only in the columns inside the range, and fills the box without one', () => {
    const arm = 0.06 // a cross is at most this far from its column
    expect(Math.max(...xs(gridShape(N, 2, [-0.5, 1.6])).map(Math.abs))).toBeLessThanOrEqual(arm)
    expect(Math.min(...xs(gridShape(N, 2, [1, 5])))).toBeGreaterThanOrEqual(2 - arm) // the x = 2 and 4 columns
    const all = xs(gridShape(N, 2))
    expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(10)
  })

  it('uses the column nearest the middle when the range falls between columns', () => {
    const s = xs(gridShape(N, 2, [0.4, 0.6]))
    expect(Math.max(...s.map((x) => Math.abs(x - 2 * Math.round(0.5 / 2))))).toBeLessThanOrEqual(0.06)
  })
})
