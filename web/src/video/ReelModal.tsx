import { useEffect, useRef } from 'react'
import { content } from '../content'
import type { VideoAsset } from '../content.types'
import { useDialog } from '../panel/useDialog'
import './video.css'

type Props = { open: boolean; onClose: () => void; reel?: VideoAsset }

/** The showreel, full screen with native controls. The only video on the site with sound. */
export default function ReelModal({ open, onClose, reel = content.reel }: Props) {
  return open && reel ? <Dialog reel={reel} onClose={onClose} /> : null
}

function Dialog({ reel, onClose }: { reel: VideoAsset; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  // Declared before useDialog so it reads the opener before the dialog takes focus.
  useEffect(() => {
    const opener = document.activeElement
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  useDialog(ref, onClose)
  // Opening it was the visitor's own click, so playing with sound is theirs; if the browser still refuses, the controls are there.
  useEffect(() => void video.current?.play()?.catch(() => {}), [])

  return (
    <div ref={ref} className="reel" role="dialog" aria-modal="true" aria-label={reel.label} tabIndex={-1} data-lenis-prevent>
      <button type="button" className="reel__close" onClick={onClose}>
        Close
      </button>
      <video ref={video} className="reel__video" controls playsInline preload="metadata" poster={reel.poster}>
        <source src={reel.webm} type="video/webm" />
        <source src={reel.mp4} type="video/mp4" />
      </video>
    </div>
  )
}
