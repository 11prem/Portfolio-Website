import { useLayoutEffect, type RefObject } from 'react'
import { setBounds, type ChapterId } from '../state/progress'

/** Measures every chapter section into the progress store, and again whenever the page's layout changes size. */
export function useChapterBounds(main: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = main.current
    if (!el) return
    const measure = () =>
      setBounds(
        [...el.querySelectorAll<HTMLElement>(':scope > section[data-chapter]')].map((s) => {
          const start = s.getBoundingClientRect().top + window.scrollY
          return { id: s.dataset.chapter as ChapterId, start, end: start + s.offsetHeight }
        }),
      )
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [main])
}
