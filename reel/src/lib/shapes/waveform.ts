import { finish, pitchFor, put, q, rng, type Shape } from './util'

/** MeetAssist: mirrored dotted bars (a VU-meter read-out), one per sample; taller bars get proportionally more points. */
export function waveformShape(n: number, samples: Float32Array): Shape {
  const r = rng(4)
  const s = new Float32Array(n * 3)
  const cols = Math.max(1, samples.length)
  const colW = 15.2 / cols
  const amp = Array.from({ length: cols }, (_, c) => 0.06 + 2.6 * Math.min(1, Math.abs(samples[c] ?? 0)))
  const cum = new Float32Array(cols)
  amp.reduce((acc, a, c) => (cum[c] = acc + a), 0)
  const total = cum[cols - 1]
  for (let i = 0; i < n; i++) {
    const pick = r() * total
    let lo = 0
    let hi = cols - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cum[mid] < pick) lo = mid + 1
      else hi = mid
    }
    put(s, i, -7.6 + (lo + 0.5) * colW, q((r() * 2 - 1) * amp[lo], pitchFor(n) * 0.8), 0)
  }
  return finish(s)
}

/** Where the resting waveform sits in the world and its dot step, so a live one can take its place. */
export type WaveLayout = { k: number; dx: number; dy: number; step: number }

const GOLDEN = 0.6180339887498949

/**
 * Rewrites the first n points of `out` in place as a live waveform: one bar per level in `bars` (0..1), same columns,
 * heights and placement as waveformShape. Unlike it, the points are spread evenly over the columns (fixed per point,
 * so a bar can change height with no point changing column) and come out sorted by x already, so a morph still
 * carries each region across. Allocation-free: this runs at 30 Hz over up to 250 000 points.
 */
export function writeWave(out: Float32Array, n: number, bars: ArrayLike<number>, { k, dx, dy, step }: WaveLayout): void {
  const cols = bars.length
  const colW = 15.2 / cols
  for (let i = 0; i < n; i++) {
    const c = Math.floor((i * cols) / n)
    const amp = 0.06 + 2.6 * Math.min(1, Math.abs(bars[c]))
    out[i * 3] = k * (-7.6 + (c + 0.5) * colW) + dx
    out[i * 3 + 1] = dy + q((((i * GOLDEN) % 1) * 2 - 1) * amp * k, step)
    out[i * 3 + 2] = 0
  }
}
