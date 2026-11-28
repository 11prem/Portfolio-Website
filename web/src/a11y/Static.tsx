import { useRef } from 'react'
import { ORDER } from '../chapters/Chapter'
import { useProgress, type ChapterId } from '../state/progress'
import './static.css'

/**
 * Reduced motion or no WebGL: the field's settled shape for each chapter as a still (public/stills, made by
 * `npm run stills`), behind the same DOM. The chapter the scroll is in shows; the swap is a 120 ms fade.
 * Only visited chapters (and the next one, so it is ready) are mounted: lazy images in a fixed stack would all load at once.
 */
export default function Static() {
  const { active } = useProgress()
  const mounted = useRef(new Set<ChapterId>()) // adding during render is idempotent, so StrictMode's double render is harmless
  mounted.current.add(active).add(ORDER[ORDER.indexOf(active) + 1] ?? active)
  return (
    <div className="static" aria-hidden="true">
      {ORDER.filter((id) => mounted.current.has(id)).map((id) => (
        <img
          key={id}
          className="static__img"
          data-chapter={id}
          data-on={id === active || undefined}
          src={`/stills/${id}.webp`}
          width={1600}
          height={900}
          alt=""
          loading={id === 'intro' ? 'eager' : 'lazy'}
          decoding="async"
        />
      ))}
    </div>
  )
}
