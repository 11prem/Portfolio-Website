import { StrictMode, createElement, type ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useContextLoss } from '../../src/field/useContextLoss'
import { usePrefersReducedMotion } from '../../src/field/usePrefersReducedMotion'
import { buildTextures } from '../../src/field/FieldPoints'

const lose = (el: HTMLCanvasElement) => el.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))

describe('useContextLoss', () => {
  it('reports a real context loss while mounted', () => {
    const onLost = vi.fn()
    const canvas = document.createElement('canvas')
    const { result } = renderHook(() => useContextLoss(onLost))
    result.current(canvas)
    lose(canvas)
    expect(onLost).toHaveBeenCalledTimes(1)
  })

  it('unmount does not call onContextLost (R3F forces a context loss on unmount)', () => {
    const onLost = vi.fn()
    const canvas = document.createElement('canvas')
    const { result, unmount } = renderHook(() => useContextLoss(onLost))
    result.current(canvas)
    unmount()
    lose(canvas)
    expect(onLost).not.toHaveBeenCalled()
  })

  it('survives the StrictMode effect double-run', () => {
    const onLost = vi.fn()
    const canvas = document.createElement('canvas')
    const wrapper = ({ children }: { children: ReactNode }) => createElement(StrictMode, null, children)
    const { result } = renderHook(() => useContextLoss(onLost), { wrapper })
    result.current(canvas)
    lose(canvas)
    expect(onLost).toHaveBeenCalledTimes(1)
  })
})

describe('usePrefersReducedMotion', () => {
  const original = window.matchMedia
  afterEach(() => {
    window.matchMedia = original
  })

  it('follows the media query at runtime', () => {
    let matches = false
    const listeners = new Set<() => void>()
    window.matchMedia = ((query: string) => ({
      get matches() {
        return matches
      },
      media: query,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    })) as unknown as typeof window.matchMedia
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)
    act(() => {
      matches = true
      listeners.forEach((fn) => fn())
    })
    expect(result.current).toBe(true)
  })
})

describe('buildTextures', () => {
  it('reports a shape whose length is not count*3 (DEV) and still builds it', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const t = buildTextures({ a: new Float32Array(30), b: new Float32Array(12) }, 10)
    expect(err).toHaveBeenCalledTimes(1)
    expect(String(err.mock.calls[0][0])).toMatch(/"b".*12.*30/)
    expect(t.map.size).toBe(2)
    expect(t.fallback).toBe(t.map.get('a'))
    err.mockRestore()
  })

  it('has no fallback texture for an empty shapes map', () => {
    const t = buildTextures({}, 10)
    expect(t.map.size).toBe(0)
    expect(t.fallback).toBeNull()
  })
})
