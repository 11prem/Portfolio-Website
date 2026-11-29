import { useEffect, useRef } from 'react'

export type Cursor = {
  /** Pointer in normalised device coords (-1..1, y up). */
  x: number
  y: number
  /** Pointer speed, NDC units per second (decays when the pointer stops). */
  speed: number
  /** False until the first move and after the pointer leaves the window. */
  inside: boolean
  t: number
}

/**
 * Reads the pointer from window events (the canvas itself is pointer-events: none, so DOM content stays
 * interactive). Returns a mutable ref read inside the render loop — no React re-renders.
 */
export function useCursor(): Cursor {
  const ref = useRef<Cursor>({ x: 0, y: 0, speed: 0, inside: false, t: 0 })
  useEffect(() => {
    const c = ref.current
    const move = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1
      const y = 1 - (e.clientY / window.innerHeight) * 2
      const dt = Math.max(1, e.timeStamp - c.t) / 1000
      const v = c.inside ? Math.hypot(x - c.x, y - c.y) / dt : 0
      c.speed = Math.min(20, Math.max(v, c.speed * 0.5))
      Object.assign(c, { x, y, inside: true, t: e.timeStamp })
    }
    const leave = () => {
      c.inside = false
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('blur', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('blur', leave)
    }
  }, [])
  return ref.current
}
