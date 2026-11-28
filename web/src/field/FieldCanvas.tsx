import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { getProgress } from '../state/progress'
import { COUNT_LITE, shouldDegrade } from './degrade'
import { palette, type RGB } from './palette'
import { CAM_Z, FieldPoints, FOV, type FieldBlend, type Shapes } from './FieldPoints'

type Props = {
  count: number
  /** One shape per chapter, each built for `count` points. Built once; chapters swap textures, not geometry. */
  shapes: Shapes
  onDegrade?: (count: number) => void
  onContextLost?: () => void
  /** Blend source; defaults to the scroll progress store. The debug page overrides it. */
  blend?: () => FieldBlend
}

const WINDOW_MS = 2000

const accent: RGB = [0, 0, 0]
/** Default blend: scroll progress, accent interpolated between the two chapters' palette colours. */
function progressBlend(): FieldBlend {
  const { from, to, mix } = getProgress()
  for (let k = 0; k < 3; k++) accent[k] = palette[from][k] + (palette[to][k] - palette[from][k]) * mix
  return { from, to, mix, accent }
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

export default function FieldCanvas({ count, shapes, onDegrade, onContextLost, blend = progressBlend }: Props) {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  const lost = useRef(onContextLost)
  lost.current = onContextLost

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: true }}
      camera={{ fov: FOV, near: 0.1, far: 100, position: [0, 0, CAM_Z] }}
      frameloop={hidden ? 'never' : 'always'}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.setAttribute('aria-hidden', 'true')
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          lost.current?.()
        })
      }}
    >
      <FieldPoints count={count} shapes={shapes} blend={blend} />
      <DegradeWatch count={count} onDegrade={onDegrade} />
    </Canvas>
  )
}
