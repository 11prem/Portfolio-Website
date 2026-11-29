import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Native scrolling under reduced motion, or where Lenis can't run (jsdom has no ResizeObserver).
const shouldScrollNatively = () =>
  typeof ResizeObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

// One Lenis + one ticker callback for the whole app, ref-counted across hook users.
let users = 0
let lenis: Lenis | null = null
let tick: ((time: number) => void) | null = null
let locks = 0 // lockScroll() holders

function acquire(): void {
  if (users++ > 0 || shouldScrollNatively()) return
  const l = new Lenis({ lerp: 0.1 })
  const t = (time: number) => l.raf(time * 1000)
  l.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(t)
  gsap.ticker.lagSmoothing(0) // Lenis owns the clock; GSAP's lag smoothing would make scroll stutter
  lenis = l
  tick = t
  if (locks > 0) l.stop()
}

function release(): void {
  if (--users > 0 || !lenis || !tick) return
  gsap.ticker.remove(tick)
  gsap.ticker.lagSmoothing(500, 33) // gsap defaults
  lenis.destroy()
  lenis = tick = null
}

// A scripted jump skips the browser's own "focus the fragment target", so do it once the scroll has landed.
const focusTarget = (target: string) => document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true })

function scrollTo(target: string | number): void {
  if (lenis) {
    if (typeof target === 'number') lenis.scrollTo(target)
    else lenis.scrollTo(target, { onComplete: () => focusTarget(target) })
    return
  }
  if (typeof target === 'number') return void window.scrollTo({ top: target, behavior: 'auto' })
  document.querySelector(target)?.scrollIntoView({ behavior: 'auto' })
  focusTarget(target)
}

/** Freezes page scroll (Lenis and native) until the returned release is called. Ref-counted; release is idempotent. */
export function lockScroll(): () => void {
  if (locks++ === 0) {
    document.documentElement.style.overflow = 'hidden'
    lenis?.stop()
  }
  let released = false
  return () => {
    if (released) return
    released = true
    if (--locks > 0) return
    document.documentElement.style.overflow = ''
    lenis?.start()
  }
}

/** Shared Lenis smooth scroll driven by the GSAP ticker; native scrolling under reduced motion. */
export function useSmoothScroll(): { scrollTo(target: string | number): void } {
  useEffect(() => {
    acquire()
    return release
  }, [])
  return { scrollTo }
}
