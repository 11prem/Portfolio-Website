import { useEffect, useEffectEvent, useState } from 'react'
import { content } from '../content'
import { buildChapterShapes, layoutFor } from './chapterShapes'
import { chooseCount } from './degrade'
import FieldCanvas from './FieldCanvas'
import type { Shapes } from './FieldPoints'

const FONT_TIMEOUT_MS = 3000

type Props = { onReady: () => void; onLost: () => void }
type Built = { shapes: Shapes; layoutWidth: number }

/**
 * The lazily loaded WebGL half of the film: builds every chapter shape for the current viewport, then mounts the
 * canvas. Rebuilds when the field degrades to fewer points or the screen turns between portrait and landscape.
 * shortcut: the layout is chosen at build time; resizing within one orientation keeps the original dot pitch.
 */
export default function FieldStage({ onReady, onLost }: Props) {
  const [count, setCount] = useState(() =>
    chooseCount({ width: window.innerWidth, cores: navigator.hardwareConcurrency || 8 }),
  )
  const [portrait, setPortrait] = useState(() => matchMedia('(orientation: portrait)').matches)
  const [built, setBuilt] = useState<Built | null>(null)
  const ready = useEffectEvent(onReady)
  const lost = useEffectEvent(onLost)

  useEffect(() => {
    const mq = matchMedia('(orientation: portrait)')
    const on = () => setPortrait(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    let live = true
    // The wordmark is rasterised in the display face, so it must be loaded first (bounded, like the loader).
    const font = document.fonts?.load('800 100px "Host Grotesk Variable"').catch(() => {})
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS))
    void Promise.race([font, timeout]).then(() => {
      if (!live) return
      const view = { width: window.innerWidth, height: window.innerHeight }
      try {
        setBuilt({ shapes: buildChapterShapes(count, content, undefined, { view }), layoutWidth: layoutFor(view).layoutWidth })
      } catch {
        lost() // a failed build must not leave the loader at 2/3 with scroll locked; the site runs without the field
      }
    })
    return () => {
      live = false
    }
  }, [count, portrait])

  useEffect(() => {
    if (built) ready()
  }, [built])

  if (!built) return null
  return (
    <FieldCanvas
      count={count}
      shapes={built.shapes}
      layoutWidth={built.layoutWidth}
      onDegrade={setCount}
      onContextLost={onLost}
    />
  )
}
