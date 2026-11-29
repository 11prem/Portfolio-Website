import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { SCREEN_ASPECT, SCREEN_RADIUS, screenNow, type ScreenBox } from '../field/layout'
import { useLayoutKey } from '../field/useLayoutKey'

const pct = (n: number) => `${+(n * 100).toFixed(4)}%`

/**
 * The UOMi screen's box as CSS variables, in the field's own world units (chapters.css turns them into pixels with the
 * same units-to-pixels scale the canvas uses). Computed by the function the field's dotted plane is built from, so the
 * recording sits on it; it is laid out again when the screen turns or crosses the card breakpoint, and when the fonts
 * have settled the text that a narrow layout stacks it above (the field measures at the same moments).
 */
export function useScreenBox(): CSSProperties {
  const key = useLayoutKey()
  const [box, setBox] = useState<ScreenBox>(screenNow)
  useLayoutEffect(() => setBox(screenNow()), [key])
  useEffect(() => {
    let live = true
    void document.fonts?.ready.then(() => live && setBox(screenNow()))
    return () => {
      live = false
    }
  }, [])
  return {
    '--sw': box.w,
    '--sx': box.x,
    '--sy': box.y,
    '--lw': box.lw,
    '--ar': SCREEN_ASPECT,
    // A circular corner: the radius is a share of the width, and its vertical share is that over the aspect.
    '--sr': `${pct(SCREEN_RADIUS)} / ${pct(SCREEN_RADIUS * SCREEN_ASPECT)}`,
  } as CSSProperties
}
