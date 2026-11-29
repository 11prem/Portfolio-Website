import { finish, pitchFor, put, type Shape } from './util'

/** UOMi: a rounded screen plane — ~88% of points on a regular pixel grid, the rest on its dotted outline. */
export function screenShape(n: number, w: number, h: number, radius: number): Shape {
  const s = new Float32Array(n * 3)
  const rad = Math.min(radius, w / 2, h / 2)
  const inside = (x: number, y: number) => {
    const dx = Math.max(Math.abs(x) - (w / 2 - rad), 0)
    const dy = Math.max(Math.abs(y) - (h / 2 - rad), 0)
    return dx * dx + dy * dy <= rad * rad
  }
  // Pixel grid at 1.4× the dot pitch: reads as a screen of discrete pixels, not a solid slab.
  const P = pitchFor(n)
  const d = P * 1.4
  const cols = Math.floor(w / d)
  const rows = Math.floor(h / d)
  const grid: [number, number][] = []
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) * (w / cols) - w / 2
      const y = (row + 0.5) * (h / rows) - h / 2
      if (inside(x, y)) grid.push([x, y])
    }
  const fill = grid.length ? Math.round(n * 0.88) : 0
  let i = 0
  for (; i < fill; i++) put(s, i, grid[i % grid.length][0], grid[i % grid.length][1], 0)
  // Outline, evenly spaced by arc length: 4 straight sides + 4 quarter arcs.
  const sx = w - 2 * rad
  const sy = h - 2 * rad
  const arc = (Math.PI / 2) * rad
  const perim = 2 * sx + 2 * sy + 4 * arc
  const rest = n - i
  const ring = Math.max(1, Math.min(rest, Math.round(perim / (P * 0.7)))) // evenly spaced outline dots
  const corners: [number, number, number][] = [
    [sx / 2, sy / 2, 0], // top-right arc starts at angle 0
    [-sx / 2, sy / 2, Math.PI / 2],
    [-sx / 2, -sy / 2, Math.PI],
    [sx / 2, -sy / 2, Math.PI * 1.5],
  ]
  const sides: [number, number, number, number, number][] = [
    [w / 2, -sy / 2, 0, 1, sy], // right side, upward
    [sx / 2, h / 2, -1, 0, sx], // top, leftward
    [-w / 2, sy / 2, 0, -1, sy], // left, downward
    [-sx / 2, -h / 2, 1, 0, sx], // bottom, rightward
  ]
  for (let k = 0; k < rest; k++) {
    let t = (((k % ring) + 0.5) / ring) * perim
    let x = 0
    let y = 0
    for (let q = 0; q < 4; q++) {
      const [x0, y0, dx, dy, len] = sides[q]
      if (t <= len) {
        x = x0 + dx * t
        y = y0 + dy * t
        break
      }
      t -= len
      if (rad > 0 && t <= arc) {
        const [cx, cy, a0] = corners[q]
        const a = a0 + t / rad
        x = cx + Math.cos(a) * rad
        y = cy + Math.sin(a) * rad
        break
      }
      t -= arc
    }
    put(s, i++, x, y, 0)
  }
  return finish(s)
}
