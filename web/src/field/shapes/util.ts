/** n points as xyz triples inside x∈[-8,8], y∈[-4.5,4.5], z∈[-3,3]. */
export type Shape = Float32Array

export const BOX = [8, 4.5, 3] as const

/** mulberry32: tiny seeded PRNG so every shape is deterministic. */
export function rng(seed = 1): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Approximate N(0,1) (Irwin–Hall, 4 terms) — cheap and bounded at ±3.5σ. */
export const gauss = (r: () => number) => (r() + r() + r() + r() - 2) * 1.732

const clamp = (v: number, m: number) => (v > m ? m : v < -m ? -m : v)

/** Writes point i, clamped into the box. */
export function put(s: Shape, i: number, x: number, y: number, z: number): void {
  s[i * 3] = clamp(x, BOX[0])
  s[i * 3 + 1] = clamp(y, BOX[1])
  s[i * 3 + 2] = clamp(z, BOX[2])
}

/** Dot pitch in world units (~4 CSS px at 1440 wide): structures are drawn as evenly spaced dots, not solid fills. */
export const PITCH = 0.045

let spreadOverride: number | null = null

/**
 * Spread factor for an n-point field: 1 at 250k, ~2.8 at 60k. Inside withSpread() the caller's value wins, so the
 * dot pitch can follow the viewport instead of the point count (a degraded desktop keeps its desktop pitch).
 */
export const spreadFor = (n: number) => spreadOverride ?? Math.max(1, (250_000 / Math.max(1, n)) ** 0.72)

/** Runs build() with every generator using `spread` as its spread factor. Synchronous and restored afterwards. */
export function withSpread<T>(spread: number, build: () => T): T {
  const prev = spreadOverride
  spreadOverride = spread
  try {
    return build()
  } finally {
    spreadOverride = prev
  }
}

/**
 * Pitch for an n-point field. The light field (60k) is the narrow-screen field, where the whole box shrinks to
 * ~0.26× to fit 375 px; at 60k the pitch is ~0.125 world ≈ 2.6 CSS px there, wide enough for 1.4 px dots to
 * stay separate instead of aliasing into moiré.
 */
export const pitchFor = (n: number) => PITCH * spreadFor(n)

/** True for the light field (narrow screens / low-power), where fine detail is dropped. */
export const isLight = (n: number) => spreadFor(n) > 1.5

/** Snap v to the dot pitch. */
export const q = (v: number, pitch = PITCH) => Math.round(v / pitch) * pitch

/**
 * Final pass for every shape. Sorts points [start, sites) left to right (counting sort on x), then spreads them
 * over [start, n) in contiguous blocks: point i stacks on site floor(i·sites/n).
 * - Sorting gives every shape the same index→position order, so a morph carries each region to its counterpart
 *   instead of sending every point across the screen (which reads as a blob).
 * - Stacked points render as one crisp dot at rest (strict depth test).
 */
export function finish(s: Shape, sites = s.length / 3, start = 0): Shape {
  const n = s.length / 3
  const m = Math.max(0, Math.min(sites, n) - start)
  if (m === 0) return s
  const B = 1024
  const bucket = new Uint16Array(m)
  const offs = new Uint32Array(B + 1)
  for (let k = 0; k < m; k++) {
    const b = Math.min(B - 1, Math.max(0, Math.floor(((s[(start + k) * 3] + 8) / 16) * B)))
    bucket[k] = b
    offs[b + 1]++
  }
  for (let b = 0; b < B; b++) offs[b + 1] += offs[b]
  const sorted = new Float32Array(m * 3)
  for (let k = 0; k < m; k++) sorted.set(s.subarray((start + k) * 3, (start + k) * 3 + 3), offs[bucket[k]]++ * 3)
  const out = new Float32Array(n * 3)
  out.set(s.subarray(0, start * 3))
  for (let i = start; i < n; i++) {
    const j = Math.floor(((i - start) * m) / (n - start))
    out[i * 3] = sorted[j * 3]
    out[i * 3 + 1] = sorted[j * 3 + 1]
    out[i * 3 + 2] = sorted[j * 3 + 2]
  }
  return out
}
