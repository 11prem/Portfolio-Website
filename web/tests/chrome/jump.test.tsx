import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const scrollTo = vi.fn()
vi.mock('../../src/scroll/useSmoothScroll', () => ({ useSmoothScroll: () => ({ scrollTo }) }))

import { useJump } from '../../src/chrome/useJump'
import { FakeResizeObserver, mockReducedMotion } from './motion'

function Links() {
  const jump = useJump()
  return (
    <>
      <a href="#x" onClick={jump('#x')}>
        section
      </a>
      <a href="#top" onClick={jump(0)}>
        top
      </a>
    </>
  )
}

let motion: ReturnType<typeof mockReducedMotion>
// fireEvent.click returns false when something called preventDefault.
const click = (name: string) => fireEvent.click(screen.getByRole('link', { name }))

describe('useJump', () => {
  beforeEach(() => {
    scrollTo.mockClear()
    location.hash = ''
    motion = mockReducedMotion(false)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    motion.restore()
  })

  it('with smooth scroll on, takes over the click: no native jump, no hash change', () => {
    render(<Links />)
    expect(click('section')).toBe(false)
    expect(scrollTo).toHaveBeenCalledWith('#x')
    expect(location.hash).toBe('')
  })

  it('under reduced motion leaves #id links to the browser, so the hash and focus move natively', async () => {
    motion.set(true)
    render(<Links />)
    expect(click('section')).toBe(true)
    expect(scrollTo).not.toHaveBeenCalled()
    await waitFor(() => expect(location.hash).toBe('#x')) // jsdom applies fragment navigation asynchronously
  })

  it('follows a live reduced-motion change', () => {
    render(<Links />)
    motion.set(true)
    expect(click('section')).toBe(true)
    motion.set(false)
    expect(click('section')).toBe(false)
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('where Lenis cannot run (no ResizeObserver) also leaves #id links to the browser', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    render(<Links />)
    expect(click('section')).toBe(true)
    expect(scrollTo).not.toHaveBeenCalled()
    await waitFor(() => expect(location.hash).toBe('#x'))
  })

  it('a numeric target has no native fallback, so it is always handled', () => {
    motion.set(true)
    render(<Links />)
    expect(click('top')).toBe(false)
    expect(scrollTo).toHaveBeenCalledWith(0)
    expect(location.hash).toBe('')
  })

  it('never touches modified clicks', () => {
    render(<Links />)
    const link = screen.getByRole('link', { name: 'section' })
    for (const mod of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }])
      expect(fireEvent.click(link, mod)).toBe(true)
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
