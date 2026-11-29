import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Shape } from './shapes/util'
import type { WaveLayout } from './shapes/waveform'
import { getWave } from '../state/wave'
import { stepWave, type WaveState } from './liveWave'
import { ink, palette, type RGB } from './palette'
import { useCursor } from './useCursor'
import vert from './field.vert.glsl?raw'
import frag from './field.frag.glsl?raw'

/** Keyed by chapter id in the film; any key works (the debug page uses shape names). */
export type Shapes = Record<string, Shape>
/** What the field shows this frame: blend `from` -> `to` by `mix`; `accents` are the two sides' tints (linear RGB). */
export type FieldBlend = { from: string; to: string; mix: number; accents: [RGB, RGB] }

export type Frame = { mix: number; motion: number; accent: RGB }

/** A search hit: which anchor (its index in the search shape, which is its passage's index) and its score. */
export type FieldHit = { index: number; score: number }
const MAX_HITS = 8 // the shader's loop bound

/**
 * The anchors to light: positions read from the shape they live in, and a strength per hit (the best is 1, the rest
 * scale down to at least 0.5 so every hit stays visible). Out-of-range indices are dropped; at most MAX_HITS are kept.
 */
export function hitUniforms(anchors: Shape | undefined, hits: FieldHit[]): { positions: RGB[]; strengths: number[] } {
  const live = hits.filter((h) => anchors && h.index >= 0 && h.index * 3 + 2 < anchors.length).slice(0, MAX_HITS)
  const best = Math.max(...live.map((h) => h.score), 1e-6)
  return {
    positions: live.map((h) => [anchors![h.index * 3], anchors![h.index * 3 + 1], anchors![h.index * 3 + 2]]),
    strengths: live.map((h) => Math.min(1, Math.max(0.5, h.score / best))),
  }
}

/**
 * Uniform values for one frame. Still mode snaps to the shown side (mix < 0.5 ? from : to) for the shape AND the
 * accent, so the frame drawn when the shown side flips is already final. Writes into `out` (no allocation).
 */
export function deriveFrame(b: FieldBlend, still: boolean, out: Frame = { mix: 0, motion: 1, accent: [0, 0, 0] }): Frame {
  const t = still ? (b.mix < 0.5 ? 0 : 1) : b.mix
  const [fa, ta] = b.accents
  for (let k = 0; k < 3; k++) out.accent[k] = t === 1 ? ta[k] : fa[k] + (ta[k] - fa[k]) * t // exact at both ends
  out.mix = t
  out.motion = still ? 0 : 1
  return out
}

/** Still mode redraws only when this changes: the shown shape and its accent. */
export function stillKey(b: FieldBlend): string {
  const to = b.mix >= 0.5
  return `${to ? b.to : b.from}|${b.accents[to ? 1 : 0].join(',')}`
}

const BOX_W = 16
const FOV = 35
const CAM_Z = 15.86 // at 16:9 the 16-unit box spans 90% of the viewport width
const MAX_TILT = THREE.MathUtils.degToRad(1.5)

/** Copies a shape into an RGB32F texture of side ceil(sqrt(count)); wraps if the shape has fewer points. */
function toTexture(shape: Shape, count: number, side: number): THREE.DataTexture {
  const data = new Float32Array(side * side * 3)
  const len = shape.length
  for (let i = 0; i < count * 3; i++) data[i] = len ? shape[i % len] : 0
  const tex = new THREE.DataTexture(data, side, side, THREE.RGBFormat, THREE.FloatType)
  tex.internalFormat = 'RGB32F'
  tex.minFilter = tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

export type FieldTextures = { map: Map<string, THREE.DataTexture>; fallback: THREE.DataTexture | null }

/** One texture per shape. Shapes built for a different count still load (wrapped) but are reported in DEV. */
export function buildTextures(shapes: Shapes, count: number): FieldTextures {
  const side = Math.ceil(Math.sqrt(count))
  const map = new Map<string, THREE.DataTexture>()
  for (const [id, s] of Object.entries(shapes)) {
    if (import.meta.env.DEV && s.length !== count * 3)
      console.error(`[field] shape "${id}" has length ${s.length}, expected ${count * 3} (count ${count})`)
    map.set(id, toTexture(s, count, side))
  }
  return { map, fallback: map.values().next().value ?? null }
}

/** Frame-rate independent exponential approach (critically damped feel without state). */
const damp = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt))

function reportMissing(t: FieldTextures, id: string, seen: Set<string>): void {
  if (t.map.has(id) || seen.has(id)) return
  seen.add(id)
  console.error(`[field] no shape for "${id}"; showing "${t.map.keys().next().value}" instead`)
}

type Props = {
  count: number
  shapes: Shapes
  blend: () => FieldBlend
  /** Reduced motion / still frame: snap the morph, no curl, drift, parallax or cursor push. */
  still: boolean
  /** Shape keys drawn as the hero (brighter, larger dots). */
  emphasis: string[]
  /** World width the shapes were laid out for; it is fitted to 90% of the viewport width. */
  layoutWidth?: number
  /** Search hits to light: anchors of the `hitShape` shape. */
  hits?: FieldHit[]
  hitShape?: string
  /** Where the MeetAssist waveform sits; without it the shape never goes live. */
  wave?: WaveLayout
}

const NO_HITS: FieldHit[] = []
const WAVE_SHAPE = 'meetassist'

export function FieldPoints({ count, shapes, blend, still, emphasis, layoutWidth = BOX_W, hits = NO_HITS, hitShape = 'search', wave }: Props) {
  const cursor = useCursor()
  const { camera } = useThree()
  const group = useRef<THREE.Group>(null)

  const geometry = useMemo(() => {
    const side = Math.ceil(Math.sqrt(count))
    const pos = new Float32Array(count * 3) // xy = texel centre; z unused
    for (let i = 0; i < count; i++) {
      pos[i * 3] = ((i % side) + 0.5) / side
      pos[i * 3 + 1] = (Math.floor(i / side) + 0.5) / side
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [count])

  const textures = useMemo(() => buildTextures(shapes, count), [shapes, count])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        // Strict depth test: points stacked on one dot (identical depth) draw once, so a dot keeps its own
        // 55–85% alpha instead of compounding to opaque, and early-z skips the hidden copies.
        depthTest: true,
        depthWrite: true,
        depthFunc: THREE.LessDepth,
        uniforms: {
          uFrom: { value: null },
          uTo: { value: null },
          uMix: { value: 0 },
          uTime: { value: 0 },
          uMotion: { value: 1 },
          uCursor: { value: new THREE.Vector3(0, 0, 0) },
          uCursorRadius: { value: 1.2 },
          uInk: { value: new THREE.Vector3(...ink) },
          uAccent: { value: new THREE.Vector3(...palette.intro) },
          uPixelRatio: { value: 1 },
          uDotScale: { value: 1 },
          uEmphasis: { value: new THREE.Vector2(0, 0) },
          uHits: { value: Array.from({ length: MAX_HITS }, () => new THREE.Vector3()) },
          uHitScores: { value: new Array<number>(MAX_HITS).fill(0) },
          uHitCount: { value: 0 },
          uHitShape: { value: new THREE.Vector2(0, 0) },
        },
      }),
    [],
  )

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => textures.map.forEach((t) => t.dispose()), [textures])
  useEffect(() => () => material.dispose(), [material])

  useEffect(() => {
    const u = material.uniforms
    const { positions, strengths } = hitUniforms(shapes[hitShape], hits)
    positions.forEach((p, i) => (u.uHits.value as THREE.Vector3[])[i].set(...p))
    strengths.forEach((s, i) => ((u.uHitScores.value as number[])[i] = s))
    u.uHitCount.value = positions.length
  }, [material, shapes, hitShape, hits])

  const ndc = useMemo(() => new THREE.Vector3(), [])
  const tilt = useRef({ x: 0, y: 0 })
  const missing = useRef(new Set<string>())
  const frame = useMemo<Frame>(() => ({ mix: 0, motion: 1, accent: [0, 0, 0] }), [])
  const live = useRef<WaveState | null>(null)

  useFrame((state, dt) => {
    if (!textures.fallback) return
    dt = Math.min(dt, 0.1)
    const u = material.uniforms
    const b = blend()
    if (import.meta.env.DEV) {
      reportMissing(textures, b.from, missing.current)
      reportMissing(textures, b.to, missing.current)
    }
    u.uFrom.value = textures.map.get(b.from) ?? textures.fallback
    u.uTo.value = textures.map.get(b.to) ?? textures.fallback
    const f = deriveFrame(b, still, frame)
    u.uMix.value = f.mix
    u.uMotion.value = f.motion
    u.uTime.value = still ? 0 : state.clock.elapsedTime
    u.uPixelRatio.value = state.viewport.dpr
    ;(u.uEmphasis.value as THREE.Vector2).set(+emphasis.includes(b.from), +emphasis.includes(b.to))
    ;(u.uHitShape.value as THREE.Vector2).set(+(b.from === hitShape), +(b.to === hitShape))

    // MeetAssist's waveform follows the mic demo: its texture array is rewritten in place, at most 30 times a second.
    const shown = b.mix < 0.5 ? b.from : b.to
    live.current = stepWave(
      live.current,
      textures.map.get(WAVE_SHAPE),
      { bars: getWave(), still, shown: shown === WAVE_SHAPE, onScreen: b.from === WAVE_SHAPE || b.to === WAVE_SHAPE },
      state.clock.elapsedTime,
      count,
      wave,
    )

    const acc = u.uAccent.value as THREE.Vector3
    if (still) acc.set(...f.accent)
    else acc.set(damp(acc.x, f.accent[0], 6, dt), damp(acc.y, f.accent[1], 6, dt), damp(acc.z, f.accent[2], 6, dt))

    // Camera: fixed distance, ≤ 1.5° parallax toward the pointer (none when still).
    const cam = camera as THREE.PerspectiveCamera
    const follow = cursor.inside && !still
    tilt.current.x = still ? 0 : damp(tilt.current.x, follow ? cursor.x * MAX_TILT : 0, 2.5, dt)
    tilt.current.y = still ? 0 : damp(tilt.current.y, follow ? cursor.y * MAX_TILT * 0.66 : 0, 2.5, dt)
    cam.position.set(Math.sin(tilt.current.x) * CAM_Z, Math.sin(tilt.current.y) * CAM_Z, 0)
    cam.position.z = Math.sqrt(Math.max(0, CAM_Z * CAM_Z - cam.position.x ** 2 - cam.position.y ** 2))
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()

    // Portrait / narrow: shrink the group so the 16-unit box still fits the width.
    const visibleW = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * cam.aspect
    const scale = Math.min(1, (visibleW * 0.9) / layoutWidth)
    group.current?.scale.setScalar(scale)
    u.uDotScale.value = Math.min(1, Math.max(0.5, Math.sqrt(scale)))

    // Pointer -> ray -> z=0 plane, in group space. Strength follows pointer speed, so pushes spring back.
    cursor.speed *= Math.exp(-dt * 6)
    ndc.set(cursor.x, cursor.y, 0.5).unproject(cam).sub(cam.position)
    const t = -cam.position.z / ndc.z
    const cu = u.uCursor.value as THREE.Vector3
    const tx = (cam.position.x + ndc.x * t) / scale
    const ty = (cam.position.y + ndc.y * t) / scale
    const target = follow ? Math.min(1, cursor.speed / 2.5) : 0
    cu.set(damp(cu.x, tx, 14, dt), damp(cu.y, ty, 14, dt), still ? 0 : damp(cu.z, target, target > cu.z ? 10 : 2.2, dt))
  })

  if (!textures.fallback) return null
  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  )
}

export { FOV, CAM_Z }
