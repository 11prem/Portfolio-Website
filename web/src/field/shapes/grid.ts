import { finish, put, q, rng, type Shape } from './util'

/** Earlier work / about: a quiet grid of small registration crosses. */
export function gridShape(n: number, spacing: number): Shape {
  const r = rng(9)
  const s = new Float32Array(n * 3)
  const nx = Math.floor(7.6 / spacing)
  const ny = Math.floor(4.2 / spacing)
  const cols = nx * 2 + 1
  const sites = cols * (ny * 2 + 1)
  const arm = Math.min(0.06, spacing * 0.12)
  for (let i = 0; i < n; i++) {
    const site = i % sites
    const x = ((site % cols) - nx) * spacing
    const y = (Math.floor(site / cols) - ny) * spacing
    const t = q((r() * 2 - 1) * arm, arm / 2) // 5 dots per arm
    if (i & 1) put(s, i, x + t, y, 0)
    else put(s, i, x, y + t, 0)
  }
  return finish(s)
}
