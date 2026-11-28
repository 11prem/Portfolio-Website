import type { ChapterId } from '../state/progress'

export type RGB = [number, number, number]

/** OKLCH (L 0..1, C, hue in degrees) -> linear sRGB, via OKLab (Ottosson's matrices). Not gamut-clipped. */
export function oklchToLinear(L: number, C: number, hDeg: number): RGB {
  const h = (hDeg * Math.PI) / 180
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

// Mirrors web/src/styles/tokens.css — keep in sync.
export const ink: RGB = oklchToLinear(0.94, 0.012, 80)

export const palette: Record<ChapterId, RGB> = {
  intro: oklchToLinear(0.94, 0.012, 80),
  agents: oklchToLinear(0.78, 0.16, 65),
  meetassist: oklchToLinear(0.8, 0.17, 150),
  search: oklchToLinear(0.82, 0.11, 210),
  uomi: oklchToLinear(0.9, 0.03, 75),
  migration: oklchToLinear(0.64, 0.15, 40),
  earlier: oklchToLinear(0.7, 0.01, 60),
  about: oklchToLinear(0.7, 0.01, 60),
  contact: oklchToLinear(0.64, 0.15, 40),
}
