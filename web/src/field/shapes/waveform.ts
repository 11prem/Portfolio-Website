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
