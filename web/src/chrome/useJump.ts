import type { MouseEvent } from 'react'
import { useSmoothScroll } from '../scroll/useSmoothScroll'

/** onClick factory for in-page links: plain clicks smooth-scroll, modified clicks (new tab etc.) stay native. */
export function useJump() {
  const { scrollTo } = useSmoothScroll()
  return (target: string | number) => (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    scrollTo(target)
  }
}
