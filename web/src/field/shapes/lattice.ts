import { finish, gauss, pitchFor, PITCH, put, q, rng, type Shape } from './util'

const GATE_X = -1.6

/**
 * Migration: reads left to right — a tangle of crossing strands (deterministic rules in), a vertical gate with
 * an aperture (the LLM reasoning step), then a clean cols×rows lattice (deterministic validation out).
 */
export function latticeShape(n: number, cols: number, rows: number): Shape {
  const r = rng(6)
  const P = pitchFor(n)
  const k3 = P / PITCH
  const s = new Float32Array(n * 3)
  const strands = Array.from({ length: 9 }, () => ({ f: 0.6 + r() * 1.4, ph: r() * 6.28, a: 0.6 + r() * 1.6 }))
  const [x0, x1, y0, y1] = [-0.6, 7.6, -3, 3]
  const dx = cols > 1 ? (x1 - x0) / (cols - 1) : 0
  const dy = rows > 1 ? (y1 - y0) / (rows - 1) : 0
  const nodeX = (c: number) => (cols > 1 ? x0 + c * dx : (x0 + x1) / 2)
  const nodeY = (k: number) => (rows > 1 ? y0 + k * dy : 0)

  for (let i = 0; i < n; i++) {
    const u = r()
    if (u < 0.3) {
      // stream: converges into the gate aperture as it approaches
      const x = -7.6 + r() * (GATE_X - 0.2 + 7.6)
      const k = (GATE_X - x) / (GATE_X + 7.6) // 1 at far left, 0 at the gate
      const st = strands[Math.floor(r() * strands.length)]
      const y = Math.sin(x * st.f + st.ph) * st.a * k + gauss(r) * (0.006 + 0.05 * k)
      put(s, i, x, y, Math.cos(x * st.f + st.ph) * 0.6 * k)
    } else if (u < 0.4) {
      // gate: two bars leaving a 0.5-tall aperture at y=0
      const y = 0.25 + q(r() * 2.2, 0.03 * k3)
      put(s, i, GATE_X, r() < 0.5 ? y : -y, 0)
    } else if (u < 0.7) {
      // lattice nodes: small filled squares
      const c = Math.floor(r() * cols)
      const k = Math.floor(r() * rows)
      put(s, i, nodeX(c) + q((r() - 0.5) * 0.12 * k3, 0.04 * k3), nodeY(k) + q((r() - 0.5) * 0.12 * k3, 0.04 * k3), 0) // 3×3 dot block
    } else if (r() < 0.5 && cols > 1) {
      // horizontal rule through a random row
      put(s, i, x0 + q(r() * (x1 - x0), P), nodeY(Math.floor(r() * rows)), 0)
    } else {
      put(s, i, nodeX(Math.floor(r() * cols)), rows > 1 ? y0 + q(r() * (y1 - y0), P) : 0, 0)
    }
  }
  return finish(s, 40_000)
}
