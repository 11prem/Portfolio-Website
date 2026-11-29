import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import type { Reel } from '../../src/content.types'
import LoopVideo from '../../src/video/LoopVideo'
import ReelModal from '../../src/video/ReelModal'
import { mockReducedMotion } from '../chrome/motion'

const sources = { webm: '/video/x.webm', mp4: '/video/x.mp4' }
const reel: Reel = { ...sources, poster: '/video/x.jpg', label: 'Test reel', duration: '0:38' }

type FakeIO = { cb: IntersectionObserverCallback; init?: IntersectionObserverInit; observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }
let observers: FakeIO[]
let play: ReturnType<typeof vi.fn>
let pause: ReturnType<typeof vi.fn>

const see = (isIntersecting: boolean) => {
  observers[0].cb([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver)
}
const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  observers = []
  play = vi.fn(() => Promise.resolve())
  pause = vi.fn()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play as never)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause as never)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn()
      disconnect = vi.fn()
      constructor(
        public cb: IntersectionObserverCallback,
        public init?: IntersectionObserverInit,
      ) {
        observers.push(this as never)
      }
    },
  )
})
afterEach(() => {
  cleanup() // unmount while the media spies are still in place
  setHidden(false)
  document.documentElement.style.overflow = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('LoopVideo', () => {
  it('is muted, inline, looping, lazy, with a poster, a label and webm before mp4', () => {
    const { container } = render(<LoopVideo sources={sources} poster="/video/x.jpg" label="Demo" />)
    const v = container.querySelector('video')!
    expect(v.muted).toBe(true)
    expect(v.loop).toBe(true)
    expect(v).toHaveAttribute('playsinline')
    expect(v).toHaveAttribute('preload', 'none')
    expect(v).toHaveAttribute('poster', '/video/x.jpg')
    expect(v).toHaveAttribute('aria-label', 'Demo')
    expect([...v.querySelectorAll('source')].map((s) => [s.getAttribute('src'), s.getAttribute('type')])).toEqual([
      ['/video/x.webm', 'video/webm'],
      ['/video/x.mp4', 'video/mp4'],
    ])
  })

  it('plays at 25% visible and pauses when it leaves', () => {
    render(<LoopVideo sources={sources} poster="p" label="Demo" />)
    expect(observers[0].init?.threshold).toBe(0.25)
    see(true)
    expect(play).toHaveBeenCalledTimes(1)
    see(false)
    expect(pause).toHaveBeenCalled()
  })

  it('stays paused while the paused prop is set, and plays again once it is released and still on screen', () => {
    const { rerender } = render(<LoopVideo sources={sources} poster="p" label="Demo" paused />)
    see(true)
    expect(play).not.toHaveBeenCalled()
    rerender(<LoopVideo sources={sources} poster="p" label="Demo" />)
    observers.at(-1)!.cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    expect(play).toHaveBeenCalledTimes(1)
    pause.mockClear()
    rerender(<LoopVideo sources={sources} poster="p" label="Demo" paused />)
    expect(pause).toHaveBeenCalled()
  })

  it('does not play before it is visible', () => {
    render(<LoopVideo sources={sources} poster="p" label="Demo" />)
    expect(play).not.toHaveBeenCalled()
  })

  it('pauses while the tab is hidden and resumes when it returns', () => {
    render(<LoopVideo sources={sources} poster="p" label="Demo" />)
    see(true)
    play.mockClear()
    setHidden(true)
    expect(pause).toHaveBeenCalled()
    expect(play).not.toHaveBeenCalled()
    setHidden(false)
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('swallows a rejected play() (autoplay policy)', async () => {
    play.mockImplementation(() => Promise.reject(new DOMException('blocked', 'NotAllowedError')))
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    render(<LoopVideo sources={sources} poster="p" label="Demo" />)
    see(true)
    await new Promise((r) => setTimeout(r, 0))
    process.off('unhandledRejection', unhandled)
    expect(unhandled).not.toHaveBeenCalled()
  })

  it('under reduced motion never autoplays and offers controls instead', () => {
    const motion = mockReducedMotion(true)
    const { container } = render(<LoopVideo sources={sources} poster="p" label="Demo" />)
    expect(observers).toHaveLength(0)
    expect(container.querySelector('video')).toHaveAttribute('controls')
    motion.restore()
  })

  it('disconnects its observer on unmount', () => {
    const { unmount } = render(<LoopVideo sources={sources} poster="p" label="Demo" />)
    unmount()
    expect(observers[0].disconnect).toHaveBeenCalled()
  })
})

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Play reel</button>
      <ReelModal open={open} onClose={() => setOpen(false)} reel={reel} />
    </>
  )
}

describe('ReelModal', () => {
  it('is a modal dialog with native controls, unmuted, that locks page scroll', async () => {
    render(<Harness />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Play reel' }))
    const d = await screen.findByRole('dialog', { name: 'Test reel' })
    expect(d).toHaveAttribute('aria-modal', 'true')
    const v = d.querySelector('video')!
    expect(v).toHaveAttribute('controls')
    expect(v.muted).toBe(false)
    expect(document.documentElement.style.overflow).toBe('hidden')
  })

  it('Escape closes it, releases the scroll lock and returns focus to the trigger', async () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Play reel' })
    trigger.focus()
    fireEvent.click(trigger)
    await screen.findByRole('dialog')
    expect(document.activeElement).not.toBe(trigger)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(trigger)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('keeps Tab inside the dialog: Tab lands on Close, Shift+Tab from Close wraps to the video', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Play reel' }))
    const d = await screen.findByRole('dialog')
    const close = screen.getByRole('button', { name: 'Close' })
    const video = d.querySelector('video')!
    const focusVideo = vi.spyOn(video, 'focus') // jsdom cannot focus a media element
    fireEvent.keyDown(d, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(focusVideo).toHaveBeenCalled()
  })

  it('renders nothing without a reel', () => {
    const shipped = content.reel // an undefined prop falls back to the shipped reel, so the shipped one is taken out for this test
    delete content.reel
    try {
      render(<ReelModal open onClose={() => {}} reel={undefined} />)
      expect(screen.queryByRole('dialog')).toBeNull()
    } finally {
      if (shipped) content.reel = shipped
    }
  })
})
