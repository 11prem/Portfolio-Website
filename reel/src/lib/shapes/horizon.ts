import { finish, pitchFor, put, q, rng, type Shape } from './util'

const Y0 = -1.2

/** Contact: one calm horizon line plus ground rows that open up towards the viewer (and come forward in z). */
export function horizonShape(n: number): Shape {
  const r = rng(8)
  const P = pitchFor(n)
  const s = new Float32Array(n * 3)
  const rows = 8
  const weights = Array.from({ length: rows }, (_, k) => 0.78 ** k)
  const total = weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < n; i++) {
    const x = q((r() * 2 - 1) * 8, P)
    if (r() < 0.5) {
      put(s, i, x, Y0, -2)
      continue
    }
    let pick = r() * total
    let k = 0
    while (k < rows - 1 && (pick -= weights[k]) > 0) k++
    const depth = 0.06 * (1.55 ** (k + 1) - 1) // 0.03 .. ~1.8 below the line
    put(s, i, q(x, P * (1 + k * 0.5)), Y0 - depth, -2 + depth * 2) // rows thin out as they near
  }
  return finish(s)
}
