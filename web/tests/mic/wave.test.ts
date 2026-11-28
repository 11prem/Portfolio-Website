import { DataTexture, FloatType, RGBFormat } from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import { buildChapterShapes, waveLayout } from '../../src/field/chapterShapes'
import { stepWave } from '../../src/field/liveWave'
import { writeWave } from '../../src/field/shapes/waveform'
import { clearWave, getWave, getWaveVersion, pushLevel, WAVE_BARS } from '../../src/state/wave'

afterEach(clearWave)

describe('wave store', () => {
  it('bumps its version on every pushed level, and only then', () => {
    const v = getWaveVersion()
    expect(getWaveVersion()).toBe(v)
    pushLevel(0.1)
    pushLevel(0.2)
    expect(getWaveVersion()).toBe(v + 2)
    clearWave()
    expect(getWaveVersion()).toBe(v + 2)
  })

  it('has nothing until a level is pushed, then the bars (newest last), and nothing again once cleared', () => {
    expect(getWave()).toBeNull()
    pushLevel(0.25)
    pushLevel(0.75)
    const bars = getWave()!
    expect(bars).toHaveLength(WAVE_BARS)
    expect([...bars.slice(-3)]).toEqual([0, 0.25, 0.75])
    expect(getWave()).toBe(bars) // one array, rewritten in place
    clearWave()
    expect(getWave()).toBeNull()
  })

  it('clears the history, so the next session does not start from the last one', () => {
    pushLevel(1)
    clearWave()
    pushLevel(0)
    expect(Math.max(...getWave()!)).toBe(0)
  })
})

const N = 6_000
const VIEW = { width: 1440, height: 900 }
const extent = (s: Float32Array, axis: number) => {
  let [lo, hi] = [Infinity, -Infinity]
  for (let i = axis; i < s.length; i += 3) [lo, hi] = [Math.min(lo, s[i]), Math.max(hi, s[i])]
  return [lo, hi]
}

describe('writeWave', () => {
  const layout = waveLayout(VIEW)
  const quiet = new Float32Array(WAVE_BARS)
  const loud = new Float32Array(WAVE_BARS).fill(1)

  it('writes into the array it is given and returns nothing new', () => {
    const out = new Float32Array(N * 3)
    expect(writeWave(out, N, loud, layout)).toBeUndefined()
    expect(extent(out, 1)[1]).toBeGreaterThan(0)
  })

  it('keeps the points sorted left to right, as every shape is, so a morph still carries regions across', () => {
    const out = new Float32Array(N * 3)
    writeWave(out, N, loud, layout)
    for (let i = 1; i < N; i++) expect(out[i * 3]).toBeGreaterThanOrEqual(out[(i - 1) * 3])
  })

  it('grows the bars with the level, mirrored about the shape centre', () => {
    const lo = new Float32Array(N * 3)
    const hi = new Float32Array(N * 3)
    writeWave(lo, N, quiet, layout)
    writeWave(hi, N, loud, layout)
    const [qa, qb] = extent(lo, 1)
    const [la, lb] = extent(hi, 1)
    expect(lb - la).toBeGreaterThan((qb - qa) * 10)
    expect((la + lb) / 2).toBeCloseTo(layout.dy, 1)
  })

  it('moves only the bars that changed, and leaves z alone', () => {
    const a = new Float32Array(N * 3)
    const b = new Float32Array(N * 3)
    const half = Float32Array.from({ length: WAVE_BARS }, (_, i) => (i < WAVE_BARS / 2 ? 1 : 0))
    writeWave(a, N, loud, layout)
    writeWave(b, N, half, layout)
    const m = (N / 2) * 3 // N / WAVE_BARS points per bar: the first half of the points is bars 0..59
    expect(b.slice(0, m)).toEqual(a.slice(0, m))
    const [ha, hb] = extent(b.slice(m), 1)
    const [fa, fb] = extent(a.slice(m), 1)
    expect(hb - ha).toBeLessThan((fb - fa) / 10)
    for (let i = 2; i < N * 3; i += 3) expect(b[i]).toBe(0)
  })

  it('lays the live bars out where the baseline waveform sits (same width, same centre line)', () => {
    for (const view of [VIEW, { width: 375, height: 812 }]) {
      const l = waveLayout(view)
      const base = buildChapterShapes(N, content, undefined, { view, sampler: () => [[0, 0]] }).meetassist
      const live = new Float32Array(N * 3)
      writeWave(live, N, loud, l)
      const [bx0, bx1] = extent(base, 0)
      const [lx0, lx1] = extent(live, 0)
      expect(lx0).toBeCloseTo(bx0, 1)
      expect(lx1).toBeCloseTo(bx1, 1)
      const [by0, by1] = extent(base, 1)
      expect(l.dy).toBeCloseTo((by0 + by1) / 2, 0)
    }
  })
})

describe('stepWave: the field side of the bridge', () => {
  const layout = waveLayout(VIEW)
  const bars = new Float32Array(WAVE_BARS).fill(1)
  const count = 600
  const baseline = () => Float32Array.from({ length: count * 3 }, (_, i) => i / 100)
  const make = () => {
    const data = baseline()
    return { data, tex: new DataTexture(data, 25, 25, RGBFormat, FloatType) }
  }
  const live = { still: false, shown: true, onScreen: true }

  it('rewrites the texture array in place and flags it for upload', () => {
    const { data, tex } = make()
    const v = tex.version
    const s = stepWave(null, tex, { ...live, bars }, 0, count, layout)
    expect(s).not.toBeNull()
    expect(tex.image.data).toBe(data)
    expect(data).not.toEqual(baseline())
    expect(tex.version).toBe(v + 1)
  })

  it('writes at most 30 times a second', () => {
    const { tex } = make()
    let s = stepWave(null, tex, { ...live, bars }, 0, count, layout)
    const v = tex.version
    s = stepWave(s, tex, { ...live, bars }, 0.01, count, layout)
    s = stepWave(s, tex, { ...live, bars }, 0.03, count, layout)
    expect(tex.version).toBe(v)
    pushLevel(0.5)
    stepWave(s, tex, { ...live, bars }, 0.034, count, layout)
    expect(tex.version).toBe(v + 1)
  })

  it('skips the write and the upload while no new level has been pushed', () => {
    const { data, tex } = make()
    let s = stepWave(null, tex, { ...live, bars }, 0, count, layout)
    const [v, frame] = [tex.version, data.slice()]
    data.fill(7) // anything the write would overwrite
    s = stepWave(s, tex, { ...live, bars }, 1, count, layout)
    expect(tex.version).toBe(v)
    expect(data.every((x) => x === 7)).toBe(true)
    pushLevel(0.5)
    stepWave(s, tex, { ...live, bars }, 2, count, layout)
    expect(tex.version).toBe(v + 1)
    expect(data).toEqual(frame)
  })

  it('does nothing in reduced motion', () => {
    const { data, tex } = make()
    expect(stepWave(null, tex, { ...live, bars, still: true }, 0, count, layout)).toBeNull()
    expect(data).toEqual(baseline())
  })

  it('does not start while another chapter is the shown one', () => {
    const { data, tex } = make()
    expect(stepWave(null, tex, { ...live, bars, shown: false }, 0, count, layout)).toBeNull()
    expect(data).toEqual(baseline())
  })

  it('holds the last frame while the shape morphs away, then restores the baseline once it is off screen', () => {
    const { data, tex } = make()
    let s = stepWave(null, tex, { ...live, bars }, 0, count, layout)
    const frame = data.slice()
    s = stepWave(s, tex, { bars: null, still: false, shown: false, onScreen: true }, 1, count, layout)
    expect(s).not.toBeNull()
    expect(data).toEqual(frame)
    s = stepWave(s, tex, { bars: null, still: false, shown: false, onScreen: false }, 2, count, layout)
    expect(s).toBeNull()
    expect(data).toEqual(baseline())
  })

  it('restores the baseline at once when the demo stops while its chapter is shown', () => {
    const { data, tex } = make()
    const s = stepWave(null, tex, { ...live, bars }, 0, count, layout)
    expect(stepWave(s, tex, { ...live, bars: null }, 1, count, layout)).toBeNull()
    expect(data).toEqual(baseline())
  })

  it('forgets a texture that was rebuilt, without touching the new one', () => {
    const a = make()
    const s = stepWave(null, a.tex, { ...live, bars }, 0, count, layout)
    const b = make()
    expect(stepWave(s, b.tex, { ...live, bars: null }, 1, count, layout)).toBeNull()
    expect(b.data).toEqual(baseline())
  })
})
