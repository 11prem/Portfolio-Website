import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { getProgress, subscribe } from '../state/progress'
import { COUNT_LITE, shouldDegrade } from './degrade'
import { palette } from './palette'
import { CAM_Z, FieldPoints, FOV, type FieldBlend, type Shapes } from './FieldPoints'
import { useContextLoss } from './useContextLoss'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

type Props = {
  count: number
  /** One shape per chapter, each built for `count` points. Built once; chapters swap textures, not geometry. */
  shapes: Shapes
  onDegrade?: (count: number) => void
  onContextLost?: () => void
  /** Blend source; defaults to the scroll progress store. The debug page overrides it. */
  blend?: () => FieldBlend
  /**
   * Static frame: no curl, drift, parallax or cursor push, morph snapped, and frames rendered only when the
   * shown shape changes. Defaults to prefers-reduced-motion (live). Task 12's ?still mode sets it explicitly.
   */
  still?: boolean
  /** Shape keys drawn as the hero (brighter, larger dots). Default: the intro wordmark. */
  emphasis?: string[]
}

const INTRO = ['intro']

const WINDOW_MS = 2000

const current: FieldBlend = { from: 'intro', to: 'intro', mix: 0, accent: [0, 0, 0] }
/** Default blend: scroll progress, accent interpolated between the two chapters' palette colours. Reuses one object. */
function progressBlend(): FieldBlend {
  const { from, to, mix } = getProgress()
  current.from = from
  current.to = to
  current.mix = mix
  for (let k = 0; k < 3; k++) current.accent[k] = palette[from][k] + (palette[to][k] - palette[from][k]) * mix
  return current
}

/** In still mode the loop is 'demand': render once per change of the shape actually shown (morph snapped). */
type StillProps = { blend: () => FieldBlend; shapes: Shapes; count: number; emphasis: string[] }
function StillDriver({ blend, shapes, count, emphasis }: StillProps) {
  const invalidate = useThree((s) => s.invalidate)
  const shown = useRef('')
  useEffect(() => {
    const check = () => {
      const b = blend()
      const key = b.mix < 0.5 ? b.from : b.to
      if (key !== shown.current) {
        shown.current = key
        invalidate()
      }
    }
    invalidate() // props changed (shapes, count, emphasis, blend source): draw once
    return subscribe(check)
  }, [invalidate, blend, shapes, count, emphasis])
  return null
}

/** Samples frame times in 2 s windows; asks once for the light field if the median frame exceeds 22 ms. */
function DegradeWatch({ count, onDegrade }: { count: number; onDegrade?: (n: number) => void }) {
  const times = useRef<number[]>([])
  const acc = useRef(0)
  const done = useRef(false)
  useFrame((_, dt) => {
    if (done.current || !onDegrade || count <= COUNT_LITE) return
    const ms = dt * 1000
    if (ms > 250) {
      // tab switch or stall: restart the window instead of polluting it
      times.current = []
      acc.current = 0
      return
    }
    times.current.push(ms)
    acc.current += ms
    if (acc.current < WINDOW_MS) return
    if (shouldDegrade(times.current)) {
      done.current = true
      onDegrade(COUNT_LITE)
    }
    times.current = []
    acc.current = 0
  })
  return null
}

export default function FieldCanvas({
  count,
  shapes,
  onDegrade,
  onContextLost,
  blend = progressBlend,
  still: stillProp,
  emphasis = INTRO,
}: Props) {
  const reduced = usePrefersReducedMotion()
  const still = stillProp ?? reduced
  const attachContextLoss = useContextLoss(onContextLost)
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: true }}
      camera={{ fov: FOV, near: 0.1, far: 100, position: [0, 0, CAM_Z] }}
      frameloop={hidden ? 'never' : still ? 'demand' : 'always'}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.setAttribute('aria-hidden', 'true')
        attachContextLoss(gl.domElement)
      }}
    >
      <FieldPoints count={count} shapes={shapes} blend={blend} still={still} emphasis={emphasis} />
      {still ? <StillDriver blend={blend} shapes={shapes} count={count} emphasis={emphasis} /> : <DegradeWatch count={count} onDegrade={onDegrade} />}
    </Canvas>
  )
}
