import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Reveal from '../../src/motion/Reveal'

const realMatchMedia = window.matchMedia
const reduceMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })) as never
}

type IO = { cb: IntersectionObserverCallback; observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }
let observers: IO[] = []
const intersect = (isIntersecting: boolean) =>
  act(() => observers[0].cb([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver))

describe('Reveal', () => {
  beforeEach(() => {
    observers = []
    reduceMotion(false)
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn()
        disconnect = vi.fn()
        constructor(public cb: IntersectionObserverCallback) {
          observers.push(this as never)
        }
      },
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    window.matchMedia = realMatchMedia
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
    expect(observers).toHaveLength(1)
    expect(observers[0].observe).toHaveBeenCalledWith(el)

    intersect(false)
    expect(el).toHaveAttribute('data-state', 'pending')

    intersect(true)
    expect(el).toHaveAttribute('data-state', 'in')
    expect(observers[0].disconnect).toHaveBeenCalled()

    intersect(false) // scrolling away never re-hides
    expect(el).toHaveAttribute('data-state', 'in')
  })

  it('under reduced motion renders the final state immediately, with no inline styles at all', () => {
    reduceMotion(true)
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
