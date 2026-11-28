import { useCallback, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Native scrolling under reduced motion, or where Lenis can't run (jsdom has no ResizeObserver).
const shouldScrollNatively = () =>
  typeof ResizeObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lenis smooth scroll driven by the GSAP ticker; native scrolling under reduced motion. */
export function useSmoothScroll(): { scrollTo(target: string | number): void } {
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    if (shouldScrollNatively()) return
    const lenis = new Lenis({ lerp: 0.1 })
    const tick = (time: number) => lenis.raf(time * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0) // Lenis owns the clock; GSAP's lag smoothing would make scroll stutter
    lenisRef.current = lenis
    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33) // gsap defaults
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const scrollTo = useCallback((target: string | number) => {
    if (lenisRef.current) return void lenisRef.current.scrollTo(target)
    if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'auto' })
    else document.querySelector(target)?.scrollIntoView({ behavior: 'auto' })
  }, [])

  return { scrollTo }
}
