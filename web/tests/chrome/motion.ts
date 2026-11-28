import { act } from '@testing-library/react'

/** A matchMedia stand-in for `prefers-reduced-motion` that can be flipped live and dispatches `change` to subscribers. */
export function mockReducedMotion(initial = false) {
  let matches = initial
  const listeners = new Set<() => void>()
  const list = {
    get matches() {
      return matches
    },
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_type: string, fn: () => void) => void listeners.add(fn),
    removeEventListener: (_type: string, fn: () => void) => void listeners.delete(fn),
  }
  const real = window.matchMedia
  window.matchMedia = (() => list) as never
  return {
    set(next: boolean) {
      matches = next
      act(() => listeners.forEach((fn) => fn()))
    },
    restore() {
      window.matchMedia = real
    },
  }
}

/** jsdom has no ResizeObserver, which useSmoothScroll reads as "Lenis can't run". Stub it for the smooth-scroll branch. */
export class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
