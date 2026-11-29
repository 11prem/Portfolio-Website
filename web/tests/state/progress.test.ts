import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  blendAt,
  getProgress,
  setBounds,
  subscribe,
  useProgress,
  type ChapterBounds,
  type ChapterId,
} from '../../src/state/progress'

const IDS: ChapterId[] = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']
// intro 0-800, then 1200-tall chapters, contact 1000 tall; total height 10400.
const make = (): ChapterBounds => {
  let y = 0
  return IDS.map((id) => {
    const h = id === 'intro' ? 800 : id === 'contact' ? 1000 : 1200
    const b = { id, start: y, end: y + h }
    y += h
    return b
  })
}
const bounds = make()
const VH = 800
const END = bounds[bounds.length - 1].end
const agents = bounds[1]

const setScrollY = (y: number) =>
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true })
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))

describe('blendAt', () => {
  it('at every chapter start mix is 0 and from === to === active', () => {
    for (const b of bounds) {
      expect(blendAt(bounds, b.start, VH)).toEqual({ from: b.id, to: b.id, mix: 0, active: b.id })
    }
  })

  it('82.5% through agents blends agents -> meetassist at mix 0.5', () => {
    const r = blendAt(bounds, agents.start + 0.825 * (agents.end - agents.start), VH)
    expect(r.from).toBe('agents')
    expect(r.to).toBe('meetassist')
    expect(Math.abs(r.mix - 0.5)).toBeLessThan(0.01)
  })

  it('holds the chapter for its first 65% and flips active at mix 0.5', () => {
    const span = agents.end - agents.start
    expect(blendAt(bounds, agents.start + 0.649 * span, VH).mix).toBe(0)
    expect(blendAt(bounds, agents.start + 0.7 * span, VH).active).toBe('agents')
    expect(blendAt(bounds, agents.start + 0.9 * span, VH).active).toBe('meetassist')
  })

  it('before the first chapter (incl. overscroll) is intro with mix 0', () => {
    for (const y of [-300, -1]) {
      expect(blendAt(bounds, y, VH)).toEqual({ from: 'intro', to: 'intro', mix: 0, active: 'intro' })
    }
  })

  it('beyond the end is contact', () => {
    for (const y of [END - VH, END, END + 5000]) {
      expect(blendAt(bounds, y, VH)).toEqual({ from: 'contact', to: 'contact', mix: 0, active: 'contact' })
    }
  })

  it('a contact shorter than the viewport is still reachable and continuous', () => {
    const short = make()
    short[8] = { id: 'contact', start: END - 300, end: END }
    short[7] = { ...short[7], end: END - 300 }
    expect(blendAt(short, END - VH, VH).active).toBe('contact') // max possible scrollY
    const before = blendAt(short, END - VH - 1, VH)
    expect(before.to).toBe('contact')
    expect(before.mix).toBeGreaterThan(0.99)
  })

  it('jump to any scroll position yields exact chapter blend', () => {
    let s = 12345 // mulberry32, deterministic
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    const ys = Array.from({ length: 200 }, () => rand() * (END + 1000) - 500)
    const walked = ys.map((y) => blendAt(bounds, y, VH)) // arbitrary-order jumps
    ys.forEach((y, i) => {
      expect(blendAt(structuredClone(bounds), y, VH)).toEqual(walked[i])
      const r = walked[i]
      expect(r.mix).toBeGreaterThanOrEqual(0)
      expect(r.mix).toBeLessThanOrEqual(1)
      expect([r.from, r.to]).toContain(r.active)
      expect(IDS.indexOf(r.to) - IDS.indexOf(r.from)).toBe(r.mix > 0 ? 1 : 0)
    })
  })
})

describe('progress store', () => {
  afterEach(async () => {
    setScrollY(0)
    setBounds([])
    await frame() // drain any pending notification so it can't leak into the next test
  })

  it('getProgress reads the current scroll and subscribers are notified once per frame', async () => {
    setBounds(bounds)
    const fn = vi.fn()
    const off = subscribe(fn)
    for (const y of [100, 900, agents.start + 0.9 * (agents.end - agents.start)]) {
      setScrollY(y)
      window.dispatchEvent(new Event('scroll'))
    }
    expect(getProgress().active).toBe('meetassist') // fresh before the frame
    expect(fn).not.toHaveBeenCalled()
    await frame()
    expect(fn).toHaveBeenCalledTimes(1)
    off()
    setScrollY(0)
    window.dispatchEvent(new Event('scroll'))
    await frame()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('useProgress re-renders with the blend after scroll', async () => {
    setBounds(bounds)
    const { result, unmount } = renderHook(() => useProgress())
    expect(result.current.active).toBe('intro')
    setScrollY(agents.start)
    window.dispatchEvent(new Event('scroll'))
    await act(frame)
    expect(result.current).toEqual({ from: 'agents', to: 'agents', mix: 0, active: 'agents' })
    unmount()
  })

  it('a getProgress() read before the scroll event does not swallow the notification', async () => {
    setBounds(bounds)
    const fn = vi.fn()
    const off = subscribe(fn)
    setScrollY(agents.start)
    getProgress() // e.g. the WebGL loop reads between the scroll and its event
    window.dispatchEvent(new Event('scroll'))
    await frame()
    expect(fn).toHaveBeenCalledTimes(1)
    off()
  })
})
