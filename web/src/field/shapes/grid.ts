import { finish, put, q, rng, type Shape } from './util'

/**
 * Earlier work / about: a quiet grid of small registration crosses.
 * `free`: the x range (world units) the crosses may stand in, so they keep out of the text beside them. The columns inside
 * it are used; if the range falls between two columns, the column nearest its middle is. Without it the grid fills the box.
 * Points stacked on a cross draw once (the strict depth test in FieldPoints), so a cross is as bright as one dot however many
 * points share it; there is nothing to cap.
 */
export function gridShape(n: number, spacing: number, free?: [number, number]): Shape {
  const r = rng(9)
  const s = new Float32Array(n * 3)
  const nx = Math.floor(7.6 / spacing)
  const ny = Math.floor(4.2 / spacing)
  const cols = nx * 2 + 1
  const all = Array.from({ length: cols }, (_, c) => c)
  const inside = free ? all.filter((c) => (c - nx) * spacing >= free[0] && (c - nx) * spacing <= free[1]) : all
  const used = inside.length ? inside : [Math.min(cols - 1, Math.max(0, Math.round(((free![0] + free![1]) / 2) / spacing) + nx))]
  const sites = used.length * (ny * 2 + 1)
  const arm = Math.min(0.06, spacing * 0.12)
  for (let i = 0; i < n; i++) {
    const site = i % sites
    const x = (used[site % used.length] - nx) * spacing
    const y = (Math.floor(site / used.length) - ny) * spacing
    const t = q((r() * 2 - 1) * arm, arm / 2) // 5 dots per arm
    if (i & 1) put(s, i, x + t, y, 0)
    else put(s, i, x, y + t, 0)
  }
  return finish(s)
}
