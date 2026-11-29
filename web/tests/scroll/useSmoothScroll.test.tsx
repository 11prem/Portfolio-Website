import { render } from '@testing-library/react'
import { gsap } from 'gsap'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { instances } = vi.hoisted(() => ({
  instances: [] as {
    opts: unknown
    on: () => void
    raf: () => void
    scrollTo: ReturnType<typeof vi.fn>
    destroy: () => void
    stop: () => void
    start: () => void
  }[],
}))
vi.mock('lenis', () => ({
  default: class {
    on = vi.fn()
    raf = vi.fn()
    scrollTo = vi.fn()
    destroy = vi.fn()
    stop = vi.fn()
    start = vi.fn()
    constructor(public opts: unknown) {
      instances.push(this)
    }
  },
}))

import { lockScroll, useSmoothScroll } from '../../src/scroll/useSmoothScroll'

let api: ReturnType<typeof useSmoothScroll>[] = []
const Consumer = () => {
  api.push(useSmoothScroll())
  return null
}
const realMatchMedia = window.matchMedia
const reduceMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q })) as never
}

describe('useSmoothScroll', () => {
  beforeEach(() => {
    api = []
    instances.length = 0
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    reduceMotion(false)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    window.matchMedia = realMatchMedia
  })

  it('is a ref-counted singleton: one Lenis and one ticker callback however many components mount', () => {
    const add = vi.spyOn(gsap.ticker, 'add')
    const remove = vi.spyOn(gsap.ticker, 'remove')
    const lag = vi.spyOn(gsap.ticker, 'lagSmoothing')
    const a = render(<Consumer />)
    const b = render(<Consumer />)
    expect(instances).toHaveLength(1)
    expect(add).toHaveBeenCalledTimes(1)
    expect(lag).toHaveBeenCalledTimes(1)
    expect(lag).toHaveBeenLastCalledWith(0)
    const tick = add.mock.calls[0][0]
    remove.mockClear() // gsap's ticker.add() itself calls remove(fn) to dedupe

    a.unmount()
    expect(remove).not.toHaveBeenCalledWith(tick)
    expect(instances[0].destroy).not.toHaveBeenCalled()
    expect(lag).toHaveBeenCalledTimes(1)

    b.unmount()
    expect(remove).toHaveBeenCalledWith(tick)
    expect(instances[0].destroy).toHaveBeenCalledTimes(1)
    expect(lag).toHaveBeenLastCalledWith(500, 33)

    render(<Consumer />).unmount() // after full teardown a new mount builds a fresh instance
    expect(instances).toHaveLength(2)
  })

  it('routes scrollTo from any caller to the shared instance', () => {
    const a = render(<Consumer />)
    const b = render(<Consumer />)
    api[0].scrollTo(120)
    api[api.length - 1].scrollTo('#about')
    expect(instances[0].scrollTo).toHaveBeenNthCalledWith(1, 120)
    expect(instances[0].scrollTo).toHaveBeenNthCalledWith(2, '#about', expect.anything())
    a.unmount()
    b.unmount()
  })

  it('uses native scrolling under reduced motion and when unmounted', () => {
    reduceMotion(true)
    window.scrollTo = vi.fn() as never
    const el = document.createElement('div')
    el.id = 'x'
    el.tabIndex = -1
    el.scrollIntoView = vi.fn()
    document.body.append(el)
    const r = render(<Consumer />)
    expect(instances).toHaveLength(0)
    api[0].scrollTo('#x')
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' })
    expect(document.activeElement).toBe(el)
    r.unmount()
    api[0].scrollTo(300)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 300, behavior: 'auto' })
    el.remove()
  })

  it('after a smooth jump to an element, focuses it without scrolling again', () => {
    const el = document.createElement('section')
    el.id = 'about'
    el.tabIndex = -1
    document.body.append(el)
    const focus = vi.spyOn(el, 'focus')
    const r = render(<Consumer />)
    api[0].scrollTo('#about')
    expect(focus).not.toHaveBeenCalled() // only once the scroll has landed
    const [, opts] = instances[0].scrollTo.mock.calls[0] as [string, { onComplete: () => void }]
    opts.onComplete()
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    r.unmount()
    el.remove()
  })

  it('lockScroll stops Lenis and the page, ref-counted, until every lock is released', () => {
    const r = render(<Consumer />)
    const releaseA = lockScroll()
    const releaseB = lockScroll()
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(instances[0].stop).toHaveBeenCalled()
    releaseA()
    releaseA() // releasing twice is harmless
    expect(document.documentElement.style.overflow).toBe('hidden')
    releaseB()
    expect(document.documentElement.style.overflow).toBe('')
    expect(instances[0].start).toHaveBeenCalled()
    r.unmount()
  })

  it('a Lenis created while locked starts stopped', () => {
    const release = lockScroll()
    const r = render(<Consumer />)
    expect(instances[0].stop).toHaveBeenCalled()
    release()
    r.unmount()
  })
})
