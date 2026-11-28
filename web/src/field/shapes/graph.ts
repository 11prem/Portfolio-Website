import { finish, pitchFor, put, rng, type Shape } from './util'

export type GraphNode = { id: string; x: number; y: number }

const R = 0.34 // node radius (world units)
const BEND = 0.55 // sideways bow for edges that have a reverse twin, so both stay visible
const CORE = 40 // Vogel-spiral dots in the core
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/** Agents: ~35% of points draw node glyphs (dotted ring + spiral core), the rest dot the directed edges. */
export function graphShape(n: number, nodes: GraphNode[], edges: [string, string][]): Shape {
  const r = rng(3)
  const P = pitchFor(n)
  const RING = Math.round((2 * Math.PI * R) / P) // evenly spaced dots on the ring
  const s = new Float32Array(n * 3)
  const byId = new Map(nodes.map((d) => [d.id, d]))
  const keys = new Set(edges.map(([a, b]) => `${a}>${b}`))
  const segs = edges
    .filter(([a, b]) => byId.has(a) && byId.has(b) && a !== b)
    .map(([a, b]) => {
      const p = byId.get(a)!
      const q = byId.get(b)!
      const len = Math.hypot(q.x - p.x, q.y - p.y)
      return { p, q, len, bend: keys.has(`${b}>${a}`) ? BEND : 0 }
    })
  const total = segs.reduce((acc, e) => acc + e.len, 0)
  const onNodes = segs.length ? Math.round(n * 0.35) : n

  for (let i = 0; i < n; i++) {
    if (i < onNodes) {
      const node = nodes[i % nodes.length]
      const k = Math.floor(r() * (RING + CORE))
      const rad = k < RING ? R : R * 0.62 * Math.sqrt((k - RING + 0.5) / CORE)
      const ang = k < RING ? (k / RING) * Math.PI * 2 : (k - RING) * GOLDEN
      put(s, i, node.x + Math.cos(ang) * rad, node.y + Math.sin(ang) * rad, 0)
      continue
    }
    let pick = r() * total
    let e = 0
    while (e < segs.length - 1 && (pick -= segs[e].len) > 0) e++
    const { p, q, len, bend } = segs[e]
    const gap = (R + 0.12) / len
    const dots = Math.max(1, Math.round((len * (1 - 2 * gap)) / P))
    const t = gap + ((Math.floor(r() * dots) + 0.5) / dots) * Math.max(0, 1 - 2 * gap)
    const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len]
    const off = bend * Math.sin(Math.PI * t)
    put(s, i, p.x + (q.x - p.x) * t - uy * off, p.y + (q.y - p.y) * t + ux * off, 0)
  }
  return finish(s)
}
