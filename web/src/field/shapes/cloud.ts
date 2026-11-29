import { finish, gauss, pitchFor, PITCH, put, q, rng, type Shape } from './util'

const HALF = [6.5, 3.8, 2.5]
const K = 3 // nearest neighbours linked per anchor

/**
 * Search: an embedding map. One exact point per anchor (the first anchors.length points), dotted links from each
 * anchor to its K nearest neighbours, and a tight knot of points on every anchor. Anchors are centred and
 * uniformly scaled to fit HALF. No ambient haze — that reads as stars.
 */
export function cloudShape(n: number, anchors: [number, number, number][]): Shape {
  const r = rng(5)
  const P = pitchFor(n)
  const s = new Float32Array(n * 3)
  const lo = [0, 1, 2].map((k) => Math.min(...anchors.map((a) => a[k])))
  const hi = [0, 1, 2].map((k) => Math.max(...anchors.map((a) => a[k])))
  const scale = Math.min(...[0, 1, 2].map((k) => HALF[k] / Math.max((hi[k] - lo[k]) / 2, 1e-6)))
  const pts = anchors.map((a) => a.map((v, k) => (v - (lo[k] + hi[k]) / 2) * scale))
  const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const links: [number[], number[], number][] = []
  pts.forEach((a, i) =>
    pts
      .map((b, j) => [j, d(a, b)] as const)
      .filter(([j]) => j !== i)
      .sort((x, y) => x[1] - y[1])
      .slice(0, K)
      .forEach(([j, len]) => j > i && links.push([a, pts[j], len])),
  )
  const total = links.reduce((acc, l) => acc + l[2], 0)
  for (let i = 0; i < n; i++) {
    if (i < pts.length) put(s, i, pts[i][0], pts[i][1], pts[i][2])
    else if (!pts.length) put(s, i, gauss(r) * 2, gauss(r) * 1.2, gauss(r) * 0.8)
    else if (links.length && r() < 0.45) {
      let pick = r() * total
      let e = 0
      while (e < links.length - 1 && (pick -= links[e][2]) > 0) e++
      const [a, b, len] = links[e]
      const dots = Math.max(1, Math.round(len / (P * 1.5)))
      const t = (Math.floor(r() * dots) + 0.5) / dots
      put(s, i, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
    } else {
      const a = pts[Math.floor(r() * pts.length)]
      const o = () => q(gauss(r) * 0.06 * (P / PITCH), 0.035 * (P / PITCH)) // knot snapped to a small voxel grid: crisp, not fuzzy
      put(s, i, a[0] + o(), a[1] + o(), a[2] + o())
    }
  }
  return finish(s, 24_000, pts.length)
}
