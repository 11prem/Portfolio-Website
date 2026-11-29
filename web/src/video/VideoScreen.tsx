import { animate, motion, useMotionValue } from 'motion/react'
import { useEffect, useRef, type PointerEvent } from 'react'
import type { VideoAsset } from '../content.types'
import { usePrefersReducedMotion } from '../field/usePrefersReducedMotion'
import LoopVideo from './LoopVideo'
import './video.css'

const MAX_TILT = 18 // degrees, each way
const DEG_PER_PX = 0.15
const SPRING = { type: 'spring', stiffness: 140, damping: 11 } as const

/** Degrees of tilt for a drag of `px` pixels, held to ±18. */
export const tiltFor = (px: number): number => Math.max(-MAX_TILT, Math.min(MAX_TILT, px * DEG_PER_PX))

type Props = { src: Pick<VideoAsset, 'webm' | 'mp4'>; poster: string; label?: string; paused?: boolean }

/**
 * A looping screen recording on a rounded plane that tilts rigidly (CSS 3D) while it is dragged and springs back on
 * release. No frame, shadow or glow: the mask is the only shape. Reduced motion: the poster, still.
 */
export default function VideoScreen({ src, poster, label = '', paused }: Props) {
  const reduced = usePrefersReducedMotion()
  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)
  const grab = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null)
  const springs = useRef<{ stop: () => void }[]>([])
  useEffect(() => () => springs.current.forEach((a) => a.stop()), [])

  if (reduced) return <img className="screen" src={poster} alt={label} />

  const release = (e: PointerEvent) => {
    if (!grab.current) return
    grab.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    springs.current = [animate(rotateX, 0, SPRING), animate(rotateY, 0, SPRING)]
  }

  return (
    <motion.div
      className="screen"
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerDown={(e) => {
        rotateX.stop()
        rotateY.stop()
        grab.current = { x: e.clientX, y: e.clientY, rx: rotateX.get(), ry: rotateY.get() }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        const g = grab.current
        if (!g) return
        rotateY.set(tiltFor(g.ry / DEG_PER_PX + e.clientX - g.x))
        rotateX.set(tiltFor(g.rx / DEG_PER_PX - (e.clientY - g.y)))
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <LoopVideo className="screen__video" sources={src} poster={poster} label={label} paused={paused} />
    </motion.div>
  )
}
