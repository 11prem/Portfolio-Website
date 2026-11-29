import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'
const mq = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY) : null)

function subscribe(fn: () => void): () => void {
  const m = mq()
  m?.addEventListener('change', fn)
  return () => m?.removeEventListener('change', fn)
}

/** Live `prefers-reduced-motion: reduce`, updating when the OS setting changes. */
export const usePrefersReducedMotion = (): boolean =>
  useSyncExternalStore(subscribe, () => mq()?.matches ?? false, () => false)
