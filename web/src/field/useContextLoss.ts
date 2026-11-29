import { useCallback, useEffect, useRef } from 'react'

/**
 * Returns `attach(canvas)` for R3F's onCreated. Reports real WebGL context losses only: R3F calls
 * gl.forceContextLoss() when the Canvas unmounts, so the listener is removed (and muted) on unmount.
 */
export function useContextLoss(onLost?: () => void): (canvas: HTMLCanvasElement) => void {
  const cb = useRef(onLost)
  cb.current = onLost
  const el = useRef<HTMLCanvasElement | null>(null)
  const unmounting = useRef(false)
  const handler = useRef((e: Event) => {
    e.preventDefault()
    if (!unmounting.current) cb.current?.()
  })

  useEffect(() => {
    unmounting.current = false
    el.current?.addEventListener('webglcontextlost', handler.current) // re-arm after StrictMode's cleanup
    const fn = handler.current
    return () => {
      unmounting.current = true
      el.current?.removeEventListener('webglcontextlost', fn)
    }
  }, [])

  return useCallback((canvas: HTMLCanvasElement) => {
    el.current = canvas
    canvas.addEventListener('webglcontextlost', handler.current)
  }, [])
}
