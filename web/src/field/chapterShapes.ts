import type { Content } from '../content.types'
import type { ChapterId } from '../state/progress'
import { cloudShape } from './shapes/cloud'
import { graphShape, type GraphNode } from './shapes/graph'
import { gridShape } from './shapes/grid'
import { horizonShape } from './shapes/horizon'
import { latticeShape } from './shapes/lattice'
import { layoutFor, NAV_PX, SCREEN_ASPECT, SCREEN_RADIUS, uomiScreen, wideFor, type Layout, type ScreenBox, type View } from './layout'
import { screenShape } from './shapes/screen'
import { BOX, gauss, PITCH, rng, withSpread, type Shape } from './shapes/util'
import { waveformShape, type WaveLayout } from './shapes/waveform'
import { wordmarkShape, type Sampler } from './shapes/wordmark'

export { layoutFor, type Layout, type View }

/** Task 7's corpus.json: one embedded position per search passage. */
export type Corpus = { id: string; pos: [number, number, number] }[]

/**
 * Portrait frames are posters: the chapter text sits in the lower half of the screen, so the shape is lifted to
 * the centre of the band between the nav and the middle of the screen (world units above the centre).
 */
function liftFor({ width, height }: View, { layoutWidth }: Layout): number {
  const pxPerUnit = Math.min((0.9 * width) / layoutWidth, height / 10)
  return (height / 4 - NAV_PX / 2) / pxPerUnit
}

/** Uniform scale + offset, clamped to the layout. Shapes are built at spread/k so their dot pitch survives the scale. */
type Place = { k?: number; dx?: number; dy?: number }

function place(s: Shape, { k = 1, dx = 0, dy = 0 }: Place, halfW: number, halfH: number): Shape {
  const lim = [Math.min(halfW, BOX[0]), halfH, BOX[2]]
  const off = [dx, dy, 0]
  for (let i = 0; i < s.length; i++) {
    const a = i % 3
    s[i] = Math.max(-lim[a], Math.min(lim[a], s[i] * k + off[a]))
  }
  return s
}

const WAVE_WIDE: Place = { k: 0.5, dx: -4.2 }
const waveTall = (up: number): Place => ({ k: 0.55, dy: up })

/** Where the MeetAssist waveform sits and its dot step: the live one (writeWave) is laid out from this, so it takes the resting one's place. */
export function waveLayout(view: View): WaveLayout {
  const layout = layoutFor(view)
  const { k = 1, dx = 0, dy = 0 } = layout.portrait ? waveTall(liftFor(view, layout)) : WAVE_WIDE
  return { k, dx, dy, step: 0.8 * PITCH * layout.spread } // 0.8: the pitch waveformShape quantises its bars to
}

const EDGES: [string, string][] = [
  ['input', 'generator'],
  ['generator', 'validator'],
  ['validator', 'generator'], // failed validation goes back for repair
  ['validator', 'reviewer'],
  ['reviewer', 'output'],
  ['reviewer', 'memory'],
  ['memory', 'generator'],
]

// Agents graph: on the right of the bias-left text when wide; a top-to-bottom zigzag when portrait.
const NODES_WIDE: GraphNode[] = [
  { id: 'input', x: 0.6, y: 2.9 },
  { id: 'generator', x: 2.7, y: 1.3 },
  { id: 'validator', x: 5.6, y: 1.3 },
  { id: 'reviewer', x: 5.6, y: -1.9 },
  { id: 'memory', x: 1.9, y: -1.6 },
  { id: 'output', x: 3.8, y: -3.6 },
]
const NODES_TALL: GraphNode[] = [
  { id: 'input', x: -2.8, y: 3.9 },
  { id: 'generator', x: 0.2, y: 2.4 },
  { id: 'validator', x: 3.2, y: 0.6 },
  { id: 'reviewer', x: 1.2, y: -1.8 },
  { id: 'memory', x: -2.8, y: -0.4 },
  { id: 'output', x: 2.6, y: -3.9 },
]

/** A speech-like signal: voiced segments (bars) separated by near-silence, as a VAD would cut it. Deterministic. */
function speech(): Float32Array {
  const r = rng(11)
  const voiced = [1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1]
  const per = 10
  return Float32Array.from({ length: voiced.length * per }, (_, i) =>
    voiced[Math.floor(i / per)] ? (0.25 + 0.75 * r()) * Math.sin((Math.PI * ((i % per) + 0.5)) / per) : 0.02 * r(),
  )
}

/** FNV-1a: a stable seed from a string id. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

/**
 * Without the real corpus, a stand-in embedding map: each passage target gets a seeded cluster centre and each
 * passage a seeded offset from it, so related passages sit together. Same ids, same map, every load.
 */
function seededAnchors(content: Content): [number, number, number][] {
  const targets = [...new Set(content.passages.map((p) => p.target))]
  const centre = new Map(
    targets.map((t) => {
      const r = rng(hash(t))
      return [t, [(r() - 0.5) * 4, (r() - 0.5) * 2.6, (r() - 0.5) * 1.6]] as const
    }),
  )
  return content.passages.map((p) => {
    const r = rng(hash(p.id))
    const [x, y, z] = centre.get(p.target)!
    return [x + gauss(r) * 0.35, y + gauss(r) * 0.25, z + gauss(r) * 0.3]
  })
}

/** `screen`: where the UOMi screen goes; the page's DOM is placed from the same box (layout.ts). */
type Opts = { view?: View; sampler?: Sampler; screen?: ScreenBox }

const SCREEN_LOCAL_H = 8 // the screen is built this tall, inside the BOX, then scaled to its real size

/**
 * One field shape per chapter, each n points (n*3 floats). Layout and dot pitch follow the viewport (see layoutFor).
 * `corpus` (Task 7) positions the search anchors; without it they are seeded from the passage ids.
 */
export function buildChapterShapes(
  n: number,
  content: Content,
  corpus?: Corpus,
  { view = { width: 1440, height: 900 }, sampler, screen = uomiScreen(view, { wide: wideFor(view) }) }: Opts = {},
): Record<ChapterId, Shape> {
  const layout = layoutFor(view)
  const { portrait, layoutWidth, spread } = layout
  const halfW = layoutWidth / 2
  const halfH = portrait ? layout.halfH : BOX[1]
  const build = (p: Place, make: () => Shape, limY = halfH) => place(withSpread(spread / (p.k ?? 1), make), p, halfW, limY)
  const pick = <T,>(wide: T, tall: T) => (portrait ? tall : wide)
  // The grid chapters' crosses stand only in the columns their text leaves free: shares of the width, in world x (a wide
  // layout maps the viewport 1:1, k = 1). Below 1024 wide the text runs edge to edge, so there is no column; the text's halo (chapters.css) covers it.
  const free = (lo: number, hi: number): [number, number] | undefined =>
    portrait || view.width < 1024 ? undefined : [((lo - 0.5) * view.width) / layout.ppu, ((hi - 0.5) * view.width) / layout.ppu]
  const up = portrait ? liftFor(view, layout) : 0

  const { name, title } = content.person
  const anchors = corpus?.length ? corpus.map((c) => c.pos) : seededAnchors(content)
  const screenW = SCREEN_LOCAL_H * SCREEN_ASPECT

  return {
    intro: build(pick({ k: 0.92, dx: -0.55, dy: 0.7 }, { k: 0.58, dy: up }), () =>
      wordmarkShape(n, [name.toUpperCase(), title.toUpperCase()], 'Host Grotesk Variable', sampler),
    ),
    agents: build({ dy: up }, () => graphShape(n, pick(NODES_WIDE, NODES_TALL), EDGES)),
    meetassist: build(pick(WAVE_WIDE, waveTall(up)), () => waveformShape(n, speech())),
    search: build(pick({ k: 0.5, dx: 3.2 }, { k: 0.62, dy: up }), () => cloudShape(n, anchors)),
    uomi: build(
      { k: screen.h / SCREEN_LOCAL_H, dx: screen.x, dy: screen.y },
      () => screenShape(n, screenW, SCREEN_LOCAL_H, SCREEN_RADIUS * screenW),
      layout.halfH, // a wide window of short aspect has more room than the BOX
    ),
    migration: build(pick({ k: 0.5, dx: 2.6 }, { k: 0.55, dy: up }), () => latticeShape(n, 6, 7)),
    earlier: build(pick({}, { k: 0.56 }), () => gridShape(n, pick(1.2, 1.2 / 0.56), free(0.22, 0.37))), // between the sticky title and the rows
    about: build(pick({}, { k: 0.56 }), () => gridShape(n, pick(2, 2 / 0.56), free(0.49, 0.58))), // between the bio and the portrait
    contact: build(pick({}, { k: 0.56 }), () => horizonShape(n)),
  }
}
