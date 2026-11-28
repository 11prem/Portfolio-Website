import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { content } from '../content'
import corpus from '../search/corpus.json'
import type { Corpus } from '../search/search'
import { useHits } from '../state/hits'
import { buildChapterShapes, layoutFor, waveLayout } from './chapterShapes'
import type { ChapterId } from '../state/progress'
import { chooseCount, COUNT_DESKTOP } from './degrade'
import FieldCanvas from './FieldCanvas'
import type { Shapes } from './FieldPoints'
import { palette, type RGB } from './palette'
import type { WaveLayout } from './shapes/waveform'

const FONT_TIMEOUT_MS = 3000
// Anchor i of the search shape is passage i: the corpus (and the seeded stand-in) are both in passage order.
const ANCHOR = new Map(content.passages.map((p, i) => [p.id, i]))

type Props = {
  onReady: () => void
  onLost: () => void
  /** Capture mode (capture-stills.mjs): draw this chapter's settled shape, full density, no motion. */
  still?: ChapterId
}
type Built = { shapes: Shapes; layoutWidth: number; wave: WaveLayout }

/**
 * The lazily loaded WebGL half of the film: builds every chapter shape for the current viewport, then mounts the
 * canvas. Rebuilds when the field degrades to fewer points or the screen turns between portrait and landscape.
 * shortcut: the layout is chosen at build time; resizing within one orientation keeps the original dot pitch.
 */
export default function FieldStage({ onReady, onLost, still }: Props) {
  const [count, setCount] = useState(() =>
    still ? COUNT_DESKTOP : chooseCount({ width: window.innerWidth, cores: navigator.hardwareConcurrency || 8 }),
  )
  const [portrait, setPortrait] = useState(() => matchMedia('(orientation: portrait)').matches)
  const [built, setBuilt] = useState<Built | null>(null)
  const ready = useEffectEvent(onReady)
  const lost = useEffectEvent(onLost)
  const hits = useHits()
  const frozen = useMemo(
    () => (still ? () => ({ from: still, to: still, mix: 0, accents: [palette[still], palette[still]] as [RGB, RGB] }) : undefined),
    [still],
  )
  const anchors = useMemo(
    () => hits.flatMap((h) => (ANCHOR.has(h.id) ? [{ index: ANCHOR.get(h.id)!, score: h.score }] : [])),
    [hits],
  )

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
        const { items } = corpus as unknown as Corpus // empty until `npm run corpus`: the anchors are then seeded from the passage ids
        setBuilt({
          shapes: buildChapterShapes(count, content, items, { view }),
          layoutWidth: layoutFor(view).layoutWidth,
          wave: waveLayout(view),
        })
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
      wave={built.wave}
      hits={anchors}
      blend={frozen}
      still={still ? true : undefined}
      onDegrade={setCount}
      onContextLost={onLost}
    />
  )
}
