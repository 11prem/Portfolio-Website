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

function acquire(): void {
  if (users++ > 0 || shouldScrollNatively()) return
  const l = new Lenis({ lerp: 0.1 })
  const t = (time: number) => l.raf(time * 1000)
  l.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(t)
  gsap.ticker.lagSmoothing(0) // Lenis owns the clock; GSAP's lag smoothing would make scroll stutter
  lenis = l
  tick = t
}

function release(): void {
  if (--users > 0 || !lenis || !tick) return
  gsap.ticker.remove(tick)
  gsap.ticker.lagSmoothing(500, 33) // gsap defaults
  lenis.destroy()
  lenis = tick = null
}

function scrollTo(target: string | number): void {
  if (lenis) return void lenis.scrollTo(target)
  if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'auto' })
  else document.querySelector(target)?.scrollIntoView({ behavior: 'auto' })
}

/** Shared Lenis smooth scroll driven by the GSAP ticker; native scrolling under reduced motion. */
export function useSmoothScroll(): { scrollTo(target: string | number): void } {
  useEffect(() => {
    acquire()
    return release
  }, [])
  return { scrollTo }
}
