import { useEffect, useState } from 'react'
import type { Reel } from '../content.types'

const PORTRAIT = '(orientation: portrait)'

/**
 * The reel's portrait cut on portrait screens, the landscape one otherwise, and it follows a rotation live. `<source media>`
 * is ignored by most browsers for `<video>`, so JS picks; callers key the `<video>` on `.mp4` so a change reloads it.
 */
export function useReelCut(reel: Reel): Pick<Reel, 'webm' | 'mp4' | 'poster'> {
  const [portrait, setPortrait] = useState(() => matchMedia(PORTRAIT).matches)
  useEffect(() => {
    const mq = matchMedia(PORTRAIT)
    const on = () => setPortrait(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return (portrait && reel.portrait) || reel
}
