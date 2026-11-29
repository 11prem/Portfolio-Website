import { useRef, useState } from 'react'
import { ORDER } from '../chapters/Chapter'
import { useProgress, type ChapterId } from '../state/progress'
import './static.css'

/**
 * Reduced motion or no WebGL: the field's settled shape for each chapter as a still (public/stills, made by
 * `npm run stills`), behind the same DOM. The chapter the scroll is in shows; the swap is a 120 ms fade.
 * Only visited chapters (and the next one, so it is ready) are mounted: lazy images in a fixed stack would all load at once.
 * Portrait screens get the 900x1600 `<id>-portrait.webp` instead of a centre crop of the landscape still.
 * The intro still carries the big wordmark; if it fails to load, `data-wordmark` lets chapters.css bring it back in the DOM.
 * Both intro files are preloaded (React hoists the links into <head>), the one the screen's orientation selects by media,
 * so the first frame is not queued behind the rest of the page on a slow network.
 */
export default function Static() {
  const { active } = useProgress()
  const [introFailed, setIntroFailed] = useState(false)
  const mounted = useRef(new Set<ChapterId>()) // adding during render is idempotent, so StrictMode's double render is harmless
  mounted.current.add(active).add(ORDER[ORDER.indexOf(active) + 1] ?? active)
  return (
    <div className="static" aria-hidden="true" data-wordmark={introFailed || undefined}>
      <link rel="preload" as="image" href="/stills/intro-portrait.webp" media="(orientation: portrait)" fetchPriority="high" />
      <link rel="preload" as="image" href="/stills/intro.webp" media="(orientation: landscape)" fetchPriority="high" />
      {ORDER.filter((id) => mounted.current.has(id)).map((id) => (
        <picture key={id}>
          <source media="(orientation: portrait)" srcSet={`/stills/${id}-portrait.webp`} />
          <img
            className="static__img"
            data-chapter={id}
            data-on={id === active || undefined}
            src={`/stills/${id}.webp`}
            width={1600}
            height={900}
            alt=""
            loading={id === 'intro' ? 'eager' : 'lazy'}
            decoding="async"
            onError={id === 'intro' ? () => setIntroFailed(true) : undefined}
          />
        </picture>
      ))}
    </div>
  )
}
