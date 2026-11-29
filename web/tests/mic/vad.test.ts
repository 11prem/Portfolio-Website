import { describe, expect, it } from 'vitest'
import { createVad, dbToLevel, demoDb, formatSegment, rmsDb } from '../../src/mic/vad'

type Vad = ReturnType<typeof createVad>
// Frames every `step` ms in [from, to) at one level.
const feed = (vad: Vad, db: number, from: number, to: number, step = 20) => {
  let last: 'speech' | 'silence' = 'silence'
  for (let t = from; t < to; t += step) last = vad.push(db, t)
  return last
}

describe('createVad', () => {
  it('finds no segment in -70 dBFS of room tone', () => {
    const vad = createVad()
    feed(vad, -70, 0, 5000)
    expect(vad.segments()).toEqual([])
  })

  it('finds one segment for 500 ms at -20 dBFS: its length is the speech plus the hangover', () => {
    const vad = createVad()
    feed(vad, -20, 0, 500)
    feed(vad, -70, 500, 2000)
    const segs = vad.segments()
    expect(segs).toHaveLength(1)
    expect(segs[0].start).toBe(0)
    // last loud frame at 480 ms, hangover 300 ms
    expect(segs[0].end - segs[0].start).toBeGreaterThanOrEqual(500 + 300 - 20)
    expect(segs[0].end - segs[0].start).toBeLessThanOrEqual(500 + 300 + 20)
  })

  it('counts a segment as soon as it is confirmed, before its hangover has run out', () => {
    const vad = createVad()
    feed(vad, -20, 0, 500)
    expect(vad.segments()).toHaveLength(1)
  })

  it('rejects a 60 ms blip: shorter than minSpeechMs', () => {
    const vad = createVad()
    feed(vad, -70, 0, 1000)
    feed(vad, -20, 1000, 1060)
    feed(vad, -70, 1060, 3000)
    expect(vad.segments()).toEqual([])
  })

  it('answers speech through the hangover and silence after it', () => {
    const vad = createVad()
    expect(feed(vad, -70, 0, 400)).toBe('silence')
    expect(feed(vad, -20, 400, 700)).toBe('speech')
    expect(vad.push(-70, 720)).toBe('speech') // inside the 300 ms hangover
    expect(feed(vad, -70, 740, 2000)).toBe('silence')
  })

  it('keeps one segment across a pause shorter than the hangover, two across a longer one', () => {
    const short = createVad()
    feed(short, -20, 0, 400)
    feed(short, -70, 400, 600) // 200 ms of quiet
    feed(short, -20, 600, 1000)
    feed(short, -70, 1000, 3000)
    expect(short.segments()).toHaveLength(1)

    const long = createVad()
    feed(long, -20, 0, 400)
    feed(long, -70, 400, 1000) // 600 ms of quiet
    feed(long, -20, 1000, 1400)
    feed(long, -70, 1400, 3000)
    expect(long.segments()).toHaveLength(2)
  })

  it('takes its threshold and timings from the options', () => {
    const vad = createVad({ threshold: -30, hangoverMs: 100, minSpeechMs: 40 })
    feed(vad, -35, 0, 1000) // below -30: nothing
    expect(vad.segments()).toEqual([])
    feed(vad, -25, 1000, 1100)
    feed(vad, -70, 1100, 2000)
    const [seg] = vad.segments()
    expect(seg.end - seg.start).toBeLessThanOrEqual(100 + 100 + 20)
  })

  it('treats digital silence (-Infinity) and NaN as silence', () => {
    const vad = createVad()
    expect(vad.push(-Infinity, 0)).toBe('silence')
    expect(vad.push(Number.NaN, 20)).toBe('silence')
    expect(vad.segments()).toEqual([])
  })

  it('hands out copies: changing the result does not change the detector', () => {
    const vad = createVad()
    feed(vad, -20, 0, 500)
    vad.segments()[0].end = 99999
    expect(vad.segments()[0].end).toBeLessThan(2000)
  })
})

describe('rmsDb', () => {
  it('is 0 dBFS for a full-scale constant and -20 for 0.1', () => {
    expect(rmsDb(new Float32Array(256).fill(1))).toBeCloseTo(0, 5)
    expect(rmsDb(new Float32Array(256).fill(0.1))).toBeCloseTo(-20, 3)
  })

  it('is finite for digital silence', () => {
    expect(Number.isFinite(rmsDb(new Float32Array(256)))).toBe(true)
  })
})

describe('dbToLevel', () => {
  it('maps -60 dB and below to 0, -10 dB and above to 1, linearly between', () => {
    expect(dbToLevel(-90)).toBe(0)
    expect(dbToLevel(-Infinity)).toBe(0)
    expect(dbToLevel(0)).toBe(1)
    expect(dbToLevel(-35)).toBeCloseTo(0.5, 5)
  })
})

describe('demoDb', () => {
  it('loops, and its speech and its silence are both found by the default detector', () => {
    const vad = createVad()
    for (let t = 0; t < 12_000; t += 33) vad.push(demoDb(t), t)
    expect(vad.segments().length).toBeGreaterThanOrEqual(4) // two loops of at least two utterances
    expect(demoDb(250)).toBe(demoDb(250 + 6000))
    expect(demoDb(0)).toBeLessThan(-45)
  })
})

describe('formatSegment', () => {
  it('reads as start (m:ss.t) and length, in mono-friendly fixed widths', () => {
    expect(formatSegment({ start: 2100, end: 3500 }, ' · ', 's')).toBe('0:02.1 · 1.4 s')
    expect(formatSegment({ start: 0, end: 300 }, ' · ', 's')).toBe('0:00.0 · 0.3 s')
    expect(formatSegment({ start: 65_900, end: 67_000 }, ' · ', 's')).toBe('1:05.9 · 1.1 s')
  })
})
