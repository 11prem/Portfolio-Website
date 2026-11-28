import type { MouseEvent } from 'react'
import { usePrefersReducedMotion } from '../field/usePrefersReducedMotion'
import { useSmoothScroll } from '../scroll/useSmoothScroll'

/**
 * onClick factory for in-page links: plain clicks smooth-scroll; modified clicks (new tab etc.) stay native.
 * When smooth scroll is off, `#id` links are left to the browser too, so the hash and focus move natively.
 */
export function useJump() {
  const { scrollTo } = useSmoothScroll()
  // Mirrors useSmoothScroll's own "scroll natively" condition, which it doesn't export.
  const native = usePrefersReducedMotion() || typeof ResizeObserver === 'undefined'
  return (target: string | number) => (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (native && typeof target === 'string') return // a numeric target (the wordmark's "top") has no native fallback
    e.preventDefault()
    scrollTo(target)
  }
}
