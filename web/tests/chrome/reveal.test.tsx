import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Reveal from '../../src/motion/Reveal'
import { mockReducedMotion } from './motion'

let motion: ReturnType<typeof mockReducedMotion>

// Reveal runs two observers per element: [0] reveals once the element clears the bottom 10% margin,
// [1] has no margin and only backs the first one up for elements parked in that last 10% (page foot).
type IO = {
  cb: IntersectionObserverCallback
  observe: ReturnType<typeof vi.fn>
  disconnect: ReturnType<typeof vi.fn>
  init?: IntersectionObserverInit
}
let observers: IO[] = []
const intersect = (which: 0 | 1, isIntersecting: boolean) =>
  act(() => observers[which].cb([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver))

describe('Reveal', () => {
  beforeEach(() => {
    observers = []
    motion = mockReducedMotion(false)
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
    vi.useRealTimers()
    vi.unstubAllGlobals()
    motion.restore()
  })

  it('renders as the element named by `as`', () => {
    render(<Reveal as="h2">Hello</Reveal>)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Hello')
  })

  it('defaults to a div', () => {
    const { container } = render(<Reveal>Hi</Reveal>)
    expect(container.firstElementChild?.tagName).toBe('DIV')
  })

  it('splits on <br> and on newlines, one masked span per line, and keeps words apart', () => {
    const { container } = render(
      <Reveal as="h2" lines>
        First line
        <br />
        Second line{'\nThird line'}
      </Reveal>,
    )
    const lines = container.querySelectorAll('.reveal__line')
    expect([...lines].map((l) => l.textContent)).toEqual(['First line', 'Second line', 'Third line'])
    expect(screen.getByRole('heading')).toHaveTextContent('First line Second line Third line')
  })

  it('without `lines` the whole content is a single masked line', () => {
    const { container } = render(<Reveal as="p">A{'\n'}B</Reveal>)
    expect(container.querySelectorAll('.reveal__line')).toHaveLength(1)
  })

  it('numbers lines for the CSS stagger', () => {
    const { container } = render(
      <Reveal lines>
        a<br />b<br />c
      </Reveal>,
    )
    const inners = [...container.querySelectorAll<HTMLElement>('.reveal__inner')]
    expect(inners.map((i) => i.style.getPropertyValue('--i'))).toEqual(['0', '1', '2'])
  })

  it('waits for the element to enter the viewport, then reveals once and stops observing', () => {
    const { container } = render(<Reveal as="h2">Hello</Reveal>)
    const el = container.firstElementChild!
    expect(el).toHaveAttribute('data-state', 'pending')
    expect(observers).toHaveLength(2)
    expect(observers[0].init?.rootMargin).toBe('0px 0px -10% 0px')
    observers.forEach((o) => expect(o.observe).toHaveBeenCalledWith(el))

    intersect(0, false)
    expect(el).toHaveAttribute('data-state', 'pending')

    intersect(0, true)
    expect(el).toHaveAttribute('data-state', 'in')
    observers.forEach((o) => expect(o.disconnect).toHaveBeenCalled())

    intersect(0, false) // scrolling away never re-hides
    expect(el).toHaveAttribute('data-state', 'in')
  })

  describe('an element parked in the last 10% of the viewport (page foot)', () => {
    it('still reveals once it has sat on screen for a moment, though it never clears the margin', () => {
      vi.useFakeTimers()
      const { container } = render(<Reveal>Contact</Reveal>)
      const el = container.firstElementChild!
      expect(observers[1].init?.rootMargin).toBeUndefined() // no margin: plain "on screen at all"

      intersect(1, true)
      act(() => void vi.advanceTimersByTime(399))
      expect(el).toHaveAttribute('data-state', 'pending')
      act(() => void vi.advanceTimersByTime(1))
      expect(el).toHaveAttribute('data-state', 'in')
      observers.forEach((o) => expect(o.disconnect).toHaveBeenCalled())
    })

    it('does not reveal an element that is only scrolled past', () => {
      vi.useFakeTimers()
      const { container } = render(<Reveal>Contact</Reveal>)
      intersect(1, true)
      act(() => void vi.advanceTimersByTime(200))
      intersect(1, false) // gone again before the dwell is up
      act(() => void vi.advanceTimersByTime(5_000))
      expect(container.firstElementChild).toHaveAttribute('data-state', 'pending')
    })

    it('leaves no timer behind once the main observer has revealed it', () => {
      vi.useFakeTimers()
      const { container } = render(<Reveal>Contact</Reveal>)
      intersect(1, true)
      intersect(0, true)
      expect(container.firstElementChild).toHaveAttribute('data-state', 'in')
      expect(vi.getTimerCount()).toBe(0)
    })

    it('leaves no timer behind on unmount', () => {
      vi.useFakeTimers()
      const { unmount } = render(<Reveal>Contact</Reveal>)
      intersect(1, true)
      unmount()
      expect(vi.getTimerCount()).toBe(0)
    })
  })

  it('under reduced motion renders the final state immediately, with no inline styles at all', () => {
    motion.set(true)
    const { container } = render(
      <Reveal as="h2" lines>
        One
        <br />
        Two
      </Reveal>,
    )
    expect(screen.getByRole('heading')).toHaveTextContent('One Two')
    expect(container.firstElementChild).toHaveAttribute('data-state', 'in')
    expect(container.querySelectorAll('[style]')).toHaveLength(0)
    expect(observers).toHaveLength(0)
  })

  it('does not re-hide content when reduced motion is switched off live', () => {
    motion.set(true)
    const { container } = render(<Reveal>Seen under reduced motion</Reveal>)
    const el = container.firstElementChild!
    expect(el).toHaveAttribute('data-state', 'in')

    motion.set(false)
    expect(el).toHaveAttribute('data-state', 'in')
    expect(observers).toHaveLength(0) // nothing left to wait for
  })

  it('reveals content that was still pending when reduced motion is switched on live, and keeps it', () => {
    const { container } = render(<Reveal>Pending</Reveal>)
    const el = container.firstElementChild!
    expect(el).toHaveAttribute('data-state', 'pending')

    motion.set(true)
    expect(el).toHaveAttribute('data-state', 'in')
    motion.set(false)
    expect(el).toHaveAttribute('data-state', 'in')
  })

  it('reveals immediately where IntersectionObserver is unavailable', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = render(<Reveal>Hi</Reveal>)
    expect(container.firstElementChild).toHaveAttribute('data-state', 'in')
  })

  it('passes className through', () => {
    const { container } = render(<Reveal className="big">Hi</Reveal>)
    expect(container.firstElementChild).toHaveClass('reveal', 'big')
  })
})
