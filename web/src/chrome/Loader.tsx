import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react'
import { usePrefersReducedMotion } from '../field/usePrefersReducedMotion'
import './chrome.css'
import './Loader.css'

const WIPE_MS = 700
const FADE_MS = 120 // reduced motion: a quick fade instead of the wipe

/** Presentational: renders the progress it is given (0..1). The caller decides what "loaded" means. */
export default function Loader({ progress, onDone }: { progress: number; onDone?: () => void }) {
  const reduced = usePrefersReducedMotion()
  // 100 is shown only once progress is complete; NaN counts as 0.
  const target = progress >= 1 ? 100 : Math.min(99, Math.round(Math.max(0, progress || 0) * 100))
  const [shown, setShown] = useState(target)
  if (target > shown) setShown(target) // the counter only ever climbs

  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)
  const finish = useEffectEvent(() => {
    setGone(true)
    onDone?.()
  })

  useEffect(() => {
    if (shown === 100) setLeaving(true)
  }, [shown])
  useEffect(() => {
    if (!leaving || gone) return // `gone` keeps a late reduced-motion flip from firing onDone a second time
    const id = setTimeout(() => finish(), reduced ? FADE_MS : WIPE_MS)
    return () => clearTimeout(id)
  }, [leaving, gone, reduced])

  if (gone) return null
  return (
    <div
      className="loader"
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={shown}
      data-leaving={leaving || undefined}
      style={{ '--exit': `${reduced ? FADE_MS : WIPE_MS}ms` } as CSSProperties}
    >
      <span className="loader__count">{String(shown).padStart(3, '0')}</span>
    </div>
  )
}
