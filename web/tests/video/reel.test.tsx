import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import { content } from '../../src/content'
import type { VideoAsset } from '../../src/content.types'
import { PlayReel, ReelLoop } from '../../src/video/Reel'
import VideoScreen, { tiltFor } from '../../src/video/VideoScreen'
import { mockReducedMotion } from '../chrome/motion'

const asset: VideoAsset = { webm: '/video/x.webm', mp4: '/video/x.mp4', poster: '/video/x.jpg', label: 'Showreel' }

const shipped = content.reel // the real reel is set in content.ts; each test starts from the state it asks for and the file leaves it as found

beforeEach(() => {
  history.replaceState(null, '', '/')
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
})
afterEach(() => {
  if (shipped) content.reel = shipped
  else delete content.reel
  document.documentElement.style.overflow = ''
  vi.restoreAllMocks()
})

describe('reel (gated on content.reel)', () => {
  it('renders nothing reel-related while content.reel is unset', () => {
    delete content.reel
    const { container } = render(
      <>
        <PlayReel />
        <ReelLoop />
      </>,
    )
    expect(container).toBeEmptyDOMElement()
    render(<App />)
    expect(screen.queryByRole('button', { name: /play reel/i })).toBeNull()
    expect(document.querySelector('.reel-band')).toBeNull()
  })

  it('with a reel: Play reel opens the dialog and the pre-Contact loop appears before Contact', () => {
    content.reel = asset
    render(<App />)
    const band = document.querySelector('.reel-band')!
    expect(band.querySelector('video')!.muted).toBe(true)
    expect(band.nextElementSibling?.id).toBe('contact')
    fireEvent.click(screen.getByRole('button', { name: /play reel/i }))
    expect(screen.getByRole('dialog', { name: 'Showreel' })).toBeInTheDocument()
  })
})

describe('VideoScreen', () => {
  it('clamps the tilt to 18 degrees either way', () => {
    expect(tiltFor(10_000)).toBe(18)
    expect(tiltFor(-10_000)).toBe(-18)
    expect(tiltFor(40)).toBeCloseTo(6)
  })

  it('is a looping video with no frame chrome', () => {
    const { container } = render(<VideoScreen src={asset} poster={asset.poster} label="Demo" />)
    expect(container.querySelector('video')).toHaveAttribute('loop')
  })

  it('under reduced motion shows the poster only: no video, no tilt', () => {
    const motion = mockReducedMotion(true)
    const { container } = render(<VideoScreen src={asset} poster={asset.poster} label="Demo" />)
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('img')).toHaveAttribute('src', '/video/x.jpg')
    motion.restore()
  })
})
