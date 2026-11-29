import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import { content } from '../../src/content'
import type { VideoAsset } from '../../src/content.types'
import { PlayReel, ReelLoop } from '../../src/video/Reel'
import { useReelCut } from '../../src/video/useReelCut'
import VideoScreen, { tiltFor } from '../../src/video/VideoScreen'
import { mockReducedMotion } from '../chrome/motion'

const asset: VideoAsset = { webm: '/video/x.webm', mp4: '/video/x.mp4', poster: '/video/x.jpg', label: 'Showreel' }
const reelAsset = { ...asset, duration: '0:38' }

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
    content.reel = reelAsset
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

describe('reel on the page', () => {
  it('portals the dialog to <body>, outside main, so nothing inside main can stack over it', () => {
    content.reel = reelAsset
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /play reel/i }))
    const dialog = screen.getByRole('dialog', { name: 'Showreel' })
    expect(dialog.parentElement).toBe(document.body)
    expect(document.querySelector('main')!.contains(dialog)).toBe(false)
  })

  it('the intro door shows the running time; the band has a label row and its own way into the dialog', () => {
    content.reel = reelAsset
    render(<App />)
    expect(screen.getByRole('button', { name: /play reel/i })).toHaveTextContent('0:38')
    const row = document.querySelector('.reel-band__row')!
    expect(row).toHaveTextContent('Showreel')
    expect(row).toHaveTextContent('0:38')
    fireEvent.click(screen.getByRole('button', { name: /watch full screen/i }))
    expect(screen.getByRole('dialog', { name: 'Showreel' })).toBeInTheDocument()
  })

  it('marks <html> while the band is on screen, for the chapter rail to step aside, and clears it after', () => {
    content.reel = reelAsset
    let seen!: (entries: { isIntersecting: boolean }[]) => void
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: typeof seen) {
          seen = cb
        }
        observe() {}
        disconnect() {}
      },
    )
    const { unmount } = render(<ReelLoop />)
    act(() => seen([{ isIntersecting: true }]))
    expect(document.documentElement).toHaveAttribute('data-reel-band')
    act(() => seen([{ isIntersecting: false }]))
    expect(document.documentElement).not.toHaveAttribute('data-reel-band')
    act(() => seen([{ isIntersecting: true }]))
    unmount()
    expect(document.documentElement).not.toHaveAttribute('data-reel-band')
    vi.unstubAllGlobals()
  })
})

describe('useReelCut', () => {
  const orientation = (portrait: boolean) => {
    let matches = portrait
    const listeners = new Set<() => void>()
    window.matchMedia = ((q: string) => ({
      get matches() {
        return q.includes('portrait') && matches
      },
      media: q,
      addEventListener: (_: string, fn: () => void) => void listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => void listeners.delete(fn),
    })) as never
    return (next: boolean) => {
      matches = next
      act(() => listeners.forEach((fn) => fn()))
    }
  }
  const real = window.matchMedia
  afterEach(() => (window.matchMedia = real))
  const portrait = { webm: '/p.webm', mp4: '/p.mp4', poster: '/p.jpg' }
  const withPortrait = { ...reelAsset, portrait }

  it('uses the portrait cut on a portrait screen and the landscape cut otherwise, following a rotation live', () => {
    const rotate = orientation(true)
    const { result } = renderHook(() => useReelCut(withPortrait))
    expect(result.current.mp4).toBe('/p.mp4')
    rotate(false)
    expect(result.current.mp4).toBe(asset.mp4)
    rotate(true)
    expect(result.current.poster).toBe('/p.jpg')
  })

  it('falls back to the landscape cut when there is no portrait one', () => {
    orientation(true)
    const { result } = renderHook(() => useReelCut(reelAsset))
    expect(result.current.mp4).toBe(asset.mp4)
  })
})
