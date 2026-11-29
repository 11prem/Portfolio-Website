import { useEffect, useRef, useState } from 'react'
import { content } from '../content'
import LoopVideo from './LoopVideo'
import ReelModal from './ReelModal'
import { useReelCut } from './useReelCut'
import './video.css'

/** The intro's door to the showreel. Renders nothing until `content.reel` exists. */
export function PlayReel() {
  const [open, setOpen] = useState(false)
  const reel = content.reel
  if (!reel) return null
  return (
    <>
      <button type="button" className="open open--reel" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Play reel
        <span className="open__rule" aria-hidden="true" />
        <span className="open__time">{reel.duration}</span>
      </button>
      <ReelModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}

/** The reel before Contact: a silent loop edge to edge, a label row under it, and the way into the full-screen cut. Renders nothing until `content.reel` exists. */
export function ReelLoop() {
  const reel = content.reel
  if (!reel) return null
  return <Band reel={reel} />
}

function Band({ reel }: { reel: NonNullable<typeof content.reel> }) {
  const [open, setOpen] = useState(false)
  const band = useRef<HTMLDivElement>(null)
  const cut = useReelCut(reel)

  // The chapter rail steps aside while the band is on screen (chrome.css reads this flag on <html>).
  useEffect(() => {
    const el = band.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const root = document.documentElement
    const io = new IntersectionObserver((entries) => root.toggleAttribute('data-reel-band', !!entries.at(-1)?.isIntersecting), {
      rootMargin: '-25% 0px -25% 0px', // only while it overlaps the middle half, where the rail sits
    })
    io.observe(el)
    return () => {
      io.disconnect()
      root.removeAttribute('data-reel-band')
    }
  }, [])

  return (
    <div ref={band} className="reel-band">
      <LoopVideo key={cut.mp4} className="reel-band__video" sources={cut} poster={cut.poster} label={reel.label} />
      <p className="meta reel-band__row">
        <span>{reel.label}</span>
        <span>{reel.duration}</span>
        <button type="button" className="open reel-band__watch" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          Watch full screen
          <span className="open__rule" aria-hidden="true" />
        </button>
      </p>
      <ReelModal open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
