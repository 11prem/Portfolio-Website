import { useLayoutEffect, useRef } from 'react'
import { useCurrentFrame, useVideoConfig } from 'remotion'
import { C } from '../tokens'
import { expoOut, useSceneLen } from './beat'
import type { Placed } from './shapes'

/** World units to px: the site's fit (16 units across landscape, 9 across portrait, 10 tall). */
export const unit = (w: number, h: number) => Math.min((0.9 * w) / (h > w ? 9 : 16), h / 10)

const D = 20 // camera distance for the slight perspective under yaw
const ALPHAS = [0.55, 0.65, 0.75, 0.85]
const DOT = 1.9 // px at 1080p
const ACCENT_SHARE = 12 // percent of points tinted in the chapter accent

// Per-point look, fixed by index so a point keeps its colour through every morph.
const look = (i: number) => {
  const h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) >>> 0
  return { accent: h % 100 < ACCENT_SHARE, a: (h >>> 8) % ALPHAS.length }
}

let seen: Uint8Array | null = null

type Props = {
  from: Placed
  to: Placed
  accent: string
  /** Morph window in frames, relative to the sequence. */
  morph: [start: number, dur: number]
  /** Yaw in radians at a frame (Search rotates its cloud). */
  yaw?: (f: number) => number
  /** Slow push-in over the scene, as a fraction (0.03 = 3%). */
  push?: number
  /** Points within this local-x band render in accent (the MeetAssist VAD playhead). */
  band?: (f: number) => [number, number] | null
}

/** The site's particle field on canvas 2D: crisp rounded squares, staggered left-to-right sweep between shapes. */
export const Field: React.FC<Props> = ({ from, to, accent, morph, yaw, push = 0.03, band }) => {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const durationInFrames = useSceneLen()
  const ref = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)
    const u = unit(width, height)
    const p = Math.min(1, Math.max(0, (frame - morph[0]) / morph[1]))
    const zoom = 1 + push * (frame / durationInFrames)
    const th = yaw?.(frame) ?? 0
    const [cs, sn] = [Math.cos(th), Math.sin(th)]
    const lit = band?.(frame) ?? null
    const n = Math.min(from.shape.length, to.shape.length) / 3
    const S = 2 // dedupe grid: half-pixel cells, so stacked points draw once (no alpha build-up)
    const gw = width * S
    if (!seen || seen.length !== gw * height * S) seen = new Uint8Array(gw * height * S)
    else seen.fill(0)
    const paths = Array.from({ length: ALPHAS.length * 2 }, () => new Path2D())
    const r = DOT * (width > height ? width / 1920 : width / 1080)

    const at = (pl: Placed, i: number, out: number[]) => {
      const { k, dx, dy } = pl.place
      let x = pl.shape[i * 3] * k
      const y = pl.shape[i * 3 + 1] * k
      let z = pl.shape[i * 3 + 2] * k
      if (th) [x, z] = [x * cs - z * sn, x * sn + z * cs]
      const s = D / (D - z)
      out[0] = x * s + dx
      out[1] = y * s + dy
    }
    const a = [0, 0]
    const b = [0, 0]
    for (let i = 0; i < n; i++) {
      const t = expoOut(Math.min(1, Math.max(0, (p - (i / n) * 0.5) / 0.5)))
      at(to, i, b)
      if (t < 1) at(from, i, a)
      const wx = t < 1 ? a[0] + (b[0] - a[0]) * t : b[0]
      const wy = t < 1 ? a[1] + (b[1] - a[1]) * t : b[1]
      const sx = width / 2 + (wx - to.place.dx) * u * zoom + to.place.dx * u
      const sy = height / 2 - ((wy - to.place.dy) * u * zoom + to.place.dy * u)
      if (sx < -4 || sy < -4 || sx > width + 4 || sy > height + 4) continue
      const cell = Math.round(sy * S) * gw + Math.round(sx * S)
      if (seen[cell]) continue
      seen[cell] = 1
      const lk = look(i)
      const inBand = lit && to.shape[i * 3] * to.place.k >= lit[0] && to.shape[i * 3] * to.place.k <= lit[1]
      paths[(lk.accent || inBand ? ALPHAS.length : 0) + (inBand ? ALPHAS.length - 1 : lk.a)].roundRect(
        sx - r / 2,
        sy - r / 2,
        r,
        r,
        r * 0.3,
      )
    }
    paths.forEach((path, j) => {
      ctx.globalAlpha = ALPHAS[j % ALPHAS.length]
      ctx.fillStyle = j < ALPHAS.length ? C.ink : accent
      ctx.fill(path)
    })
    ctx.globalAlpha = 1
  }, [frame, width, height, durationInFrames, from, to, accent, morph, yaw, push, band])

  return <canvas ref={ref} width={width} height={height} style={{ position: 'absolute', inset: 0 }} />
}
