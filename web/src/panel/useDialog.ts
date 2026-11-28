import { useEffect, useEffectEvent, type RefObject } from 'react'
import { lockScroll } from '../scroll/useSmoothScroll'

const FOCUSABLE = 'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])'

/** A modal dialog's behaviour: page scroll locked, focus moved onto `ref`, Escape closes, Tab and Shift+Tab wrap inside it. */
export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void): void {
  const close = useEffectEvent(onClose)

  useEffect(() => lockScroll(), [])
  useEffect(() => ref.current?.focus({ preventScroll: true }), [ref])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close()
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hidden)
      if (!items.length) return
      const i = items.indexOf(document.activeElement as HTMLElement)
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : -1) : i === -1 || i === items.length - 1 ? 0 : -1
      if (next < 0) return
      e.preventDefault()
      items[next].focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [ref])
}
