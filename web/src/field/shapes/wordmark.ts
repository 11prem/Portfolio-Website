import { finish, isLight, put, spreadFor, type Shape } from './util'

export type Sampler = (lines: string[]) => [number, number][]

const HEX = 6 // hex-lattice pitch in source pixels at full density (~3 CSS px at 1440): a halftone of dots

/**
 * Rasterises lines with the given font on an offscreen canvas and returns every filled pixel (y down).
 * Line 0 is the wordmark; later lines are set at 0.2× beneath it, left-aligned. Fonts must already be loaded
 * (await document.fonts.load(...)) or the browser silently falls back.
 */
export function canvasSampler(fontFamily: string, width = 2400): Sampler {
  return (lines) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    if (!ctx) return []
    const font = (px: number) => `800 ${px}px "${fontFamily}"`
    const setFont = (px: number) => {
      ctx.font = font(px)
      ctx.letterSpacing = `${-0.04 * px}px`
    }
    setFont(100)
    const big = (100 * width * 0.96) / Math.max(1, ctx.measureText(lines[0] ?? '').width)
    const sizes = lines.map((_, k) => (k === 0 ? big : big * 0.2))
    const lineH = sizes.map((px, k) => px * (k === 0 ? 0.8 : 1.15))
    const pad = Math.ceil(big * 0.1)
    const H = Math.ceil(lineH.reduce((a, b) => a + b, 0) + pad * 2 + big * 0.1)
    ctx.canvas.width = width
    ctx.canvas.height = H
    ctx.fillStyle = 'white'
    ctx.textBaseline = 'alphabetic'
    let y = pad
    lines.forEach((text, k) => {
      setFont(sizes[k])
      y += k === 0 ? sizes[k] * 0.74 : lineH[k] + big * 0.04 // cap height of line 0, then a small gap
      ctx.fillText(text, width * 0.02 + (k === 0 ? 0 : big * 0.03), y)
    })
    const data = ctx.getImageData(0, 0, width, H).data
    const out: [number, number][] = []
    for (let py = 0; py < H; py++)
      for (let px = 0; px < width; px++) if (data[(py * width + px) * 4 + 3] > 127) out.push([px, py])
    return out
  }
}

/** Intro: the giant wordmark as a crisp hex halftone of dots, centred and fitted to 14.4 × 8 world units. */
export function wordmarkShape(n: number, lines: string[], fontFamily: string, sampler?: Sampler): Shape {
  let pts = (sampler ?? canvasSampler(fontFamily))(lines)
  const s = new Float32Array(n * 3)
  if (pts.length === 0) return s
  // Light (narrow-screen) field: drop the subline. At ~12 CSS px tall it breaks up into noise as dots, and the
  // page's real <h1> carries the text anyway. The main line then fills the width.
  if (isLight(n) && lines.length > 1) {
    const start = sublineStart(pts)
    if (start < Infinity) pts = pts.filter(([, y]) => y < start)
  }
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const [x, y] of pts) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  // Keep only pixels on a hex lattice; every other point stacks onto those dots. The halftone spreads with the
  // light field (a little more than other shapes, since hero dots are larger).
  const hex = 2 * Math.round((HEX * spreadFor(n) ** 1.2) / 2) // even, so the odd-row offset is whole
  const row = Math.round(hex * 0.866)
  const sites = pts.filter(([x, y]) => y % row === 0 && (x + ((y / row) % 2) * (hex / 2)) % hex === 0)
  const dots = sites.length ? sites : pts
  const scale = Math.min(14.4 / (maxX - minX + 1), 8 / (maxY - minY + 1))
  const [cx, cy] = [(minX + maxX + 1) / 2, (minY + maxY + 1) / 2]
  const m = Math.min(n, dots.length)
  for (let i = 0; i < m; i++) {
    const [x, y] = dots[Math.floor((i * dots.length) / m)] // even subsample if there are more dots than points
    put(s, i, (x + 0.5 - cx) * scale, -(y + 0.5 - cy) * scale, 0)
  }
  return finish(s, m)
}

/** First source row below the widest run of empty rows (the gap between wordmark and subline); Infinity if none. */
function sublineStart(pts: [number, number][]): number {
  let [minY, maxY] = [Infinity, -Infinity]
  for (const [, y] of pts) {
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const filled = new Uint8Array(maxY - minY + 1)
  for (const [, y] of pts) filled[y - minY] = 1
  let best = 0
  let split = Infinity
  for (let y = 0, run = 0; y < filled.length; y++) {
    run = filled[y] ? 0 : run + 1
    if (run > best && y + 1 < filled.length && filled[y + 1]) {
      best = run
      split = minY + y + 1
    }
  }
  return split
}
