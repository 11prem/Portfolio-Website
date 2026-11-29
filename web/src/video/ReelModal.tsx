import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { content } from '../content'
import type { Reel } from '../content.types'
import { useDialog } from '../panel/useDialog'
import { useReelCut } from './useReelCut'
import './video.css'

type Props = { open: boolean; onClose: () => void; reel?: Reel }

/** The showreel, full screen with native controls. Portalled to <body>: inside <main> its z-index would count only within main, under the nav and rail. */
export default function ReelModal({ open, onClose, reel = content.reel }: Props) {
  return open && reel ? createPortal(<Dialog reel={reel} onClose={onClose} />, document.body) : null
}

function Dialog({ reel, onClose }: { reel: Reel; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const cut = useReelCut(reel)

  // Declared before useDialog so it reads the opener before the dialog takes focus. The page behind is inert while it is open
  // (no focus, clicks or screen reader); inert comes off before focus goes back, since an inert opener cannot take it.
  useEffect(() => {
    const opener = document.activeElement
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')
    return () => {
      root?.removeAttribute('inert')
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  useDialog(ref, onClose)
  // Opening it was the visitor's own click, so playing is theirs; if the browser still refuses, the controls are there.
  useEffect(() => void video.current?.play()?.catch(() => {}), [cut.mp4])

  return (
    <div ref={ref} className="reel" role="dialog" aria-modal="true" aria-label={reel.label} tabIndex={-1} data-lenis-prevent>
      <button type="button" className="reel__close" onClick={onClose}>
        Close
      </button>
      <video key={cut.mp4} ref={video} className="reel__video" controls playsInline preload="metadata" poster={cut.poster}>
        <source src={cut.webm} type="video/webm" />
        <source src={cut.mp4} type="video/mp4" />
      </video>
    </div>
  )
}
