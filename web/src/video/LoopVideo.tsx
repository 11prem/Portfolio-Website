import { useEffect, useRef } from 'react'
import type { VideoAsset } from '../content.types'
import { usePrefersReducedMotion } from '../field/usePrefersReducedMotion'

type Props = {
  sources: Pick<VideoAsset, 'webm' | 'mp4'>
  poster: string
  label: string
  className?: string
  /** Always shown where the video is the content itself (the panel); reduced motion shows them regardless. */
  controls?: boolean
  /** Held paused whatever is on screen (a project panel is open over it). */
  paused?: boolean
}

/** A silent loop that plays only while a quarter of it is on screen, the tab is visible and it is not `paused`. webm first, mp4 as the fallback. */
export default function LoopVideo({ sources, poster, label, className, controls, paused }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const v = ref.current
    if (!v || reduced || typeof IntersectionObserver === 'undefined') return
    let seen = false
    const sync = () => {
      if (seen && !document.hidden && !paused) void v.play()?.catch(() => {}) // autoplay policy may refuse; the poster stays
      else v.pause()
    }
    const io = new IntersectionObserver(
      (entries) => {
        seen = !!entries.at(-1)?.isIntersecting // the newest entry is the element's current state
        sync()
      },
      { threshold: 0.25 },
    )
    io.observe(v)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
      v.pause()
    }
  }, [reduced, paused])

  return (
    <video
      ref={ref}
      className={className}
      muted
      playsInline
      loop
      preload="none"
      poster={poster}
      aria-label={label}
      controls={controls || reduced}
    >
      <source src={sources.webm} type="video/webm" />
      <source src={sources.mp4} type="video/mp4" />
    </video>
  )
}
