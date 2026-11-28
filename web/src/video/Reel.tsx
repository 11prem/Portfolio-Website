import { useState } from 'react'
import { content } from '../content'
import LoopVideo from './LoopVideo'
import ReelModal from './ReelModal'
import './video.css'

/** The intro's door to the showreel. Renders nothing until `content.reel` exists. */
export function PlayReel() {
  const [open, setOpen] = useState(false)
  if (!content.reel) return null
  return (
    <>
      <button type="button" className="open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Play reel
        <span className="open__rule" aria-hidden="true" />
      </button>
      <ReelModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}

/** A full-bleed silent loop of the reel before Contact. Renders nothing until `content.reel` exists. */
export function ReelLoop() {
  const reel = content.reel
  if (!reel) return null
  return (
    <div className="reel-band">
      <LoopVideo className="reel-band__video" sources={reel} poster={reel.poster} label={reel.label} />
    </div>
  )
}
