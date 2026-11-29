import { finish, gauss, put, q, rng, type Shape } from './util'

/**
 * Loader state: sparse occupancy of a coarse grid (think sparse-matrix plot), dense at the centre line and
 * thinning out — data waiting to be arranged, never a uniform starfield.
 */
export function noiseShape(n: number, seed = 1): Shape {
  const r = rng(seed)
  const s = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) put(s, i, q((r() * 2 - 1) * 7.6, 0.18), q(gauss(r) * 1.2, 0.18), gauss(r) * 0.12)
  return finish(s, 9_000)
}
