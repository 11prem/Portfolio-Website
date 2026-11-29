import { content } from '../../../web/src/content'
import { cloudShape } from './shapes/cloud'
import { graphShape, type GraphNode } from './shapes/graph'
import { horizonShape } from './shapes/horizon'
import { latticeShape } from './shapes/lattice'
import { noiseShape } from './shapes/noise'
import { screenShape } from './shapes/screen'
import { gauss, rng, withSpread, type Shape } from './shapes/util'
import { waveformShape } from './shapes/waveform'
import { wordmarkShape } from './shapes/wordmark'

/** Points per shape. Stacked points collapse to one dot at rest (see Field), so this only sets edge density. */
export const N = 40_000

/** UOMi screen height in world units; the footage mask in Uomi.tsx uses the same value. */
export const screenH = (portrait: boolean) => (portrait ? 7.6 : 7.2)

export type Place = { k: number; dx: number; dy: number }
export type FieldKey = 'noise' | 'wordmark' | 'graph' | 'wave' | 'cloud' | 'screen' | 'lattice' | 'horizon'
export type Placed = { shape: Shape; place: Place }

// Graph, speech signal and seeded embedding map: same data as web/src/field/chapterShapes.ts.
const EDGES: [string, string][] = [
  ['input', 'generator'],
  ['generator', 'validator'],
  ['validator', 'generator'],
  ['validator', 'reviewer'],
  ['reviewer', 'output'],
  ['reviewer', 'memory'],
  ['memory', 'generator'],
]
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

function speech(): Float32Array {
  const r = rng(11)
  const voiced = [1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1]
  const per = 10
  return Float32Array.from({ length: voiced.length * per }, (_, i) =>
    voiced[Math.floor(i / per)] ? (0.25 + 0.75 * r()) * Math.sin((Math.PI * ((i % per) + 0.5)) / per) : 0.02 * r(),
  )
}

function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

function seededAnchors(): [number, number, number][] {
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

const cache = new Map<string, Record<FieldKey, Placed>>()

/** Every field shape for one orientation, with where it sits. Needs Host Grotesk loaded (the wordmark samples it). */
export function fieldShapes(portrait: boolean): Record<FieldKey, Placed> {
  const hit = cache.get(String(portrait))
  if (hit) return hit
  const pick = <T,>(wide: T, tall: T) => (portrait ? tall : wide)
  // Shapes are built at spread 1/k so the dot pitch survives the scale (as the site does).
  const make = (place: Place, build: () => Shape): Placed => ({ shape: withSpread(1 / place.k, build), place })
  const { name, title } = content.person
  const out: Record<FieldKey, Placed> = {
    noise: make({ k: pick(1, 0.56), dx: 0, dy: pick(0, 3) }, () => noiseShape(N, 3)),
    wordmark: make(pick({ k: 0.86, dx: -0.6, dy: 0.9 }, { k: 0.56, dx: 0, dy: 3.4 }), () =>
      wordmarkShape(N, [name.toUpperCase(), title.toUpperCase()], 'Host Grotesk Variable'),
    ),
    graph: make({ k: 1, dx: 0, dy: pick(0, 3.6) }, () => graphShape(N, pick(NODES_WIDE, NODES_TALL), EDGES)),
    wave: make(pick({ k: 0.46, dx: -4.1, dy: -1.9 }, { k: 0.55, dx: 0, dy: 5.6 }), () => waveformShape(N, speech())),
    cloud: make(pick({ k: 0.5, dx: 3.6, dy: 0.2 }, { k: 0.62, dx: 0, dy: 3.6 }), () => cloudShape(N, seededAnchors())),
    screen: make({ k: 1, dx: pick(4.4, 0), dy: pick(0, 3.4) }, () => screenShape(N, (screenH(portrait) * 780) / 1688, screenH(portrait), 0.42)),
    lattice: make(pick({ k: 0.5, dx: 3.2, dy: 0 }, { k: 0.55, dx: 0, dy: 3.6 }), () => latticeShape(N, 6, 7)),
    horizon: make(pick({ k: 1, dx: 0, dy: -0.9 }, { k: 0.56, dx: 0, dy: -1.2 }), () => horizonShape(N)),
  }
  cache.set(String(portrait), out)
  return out
}
