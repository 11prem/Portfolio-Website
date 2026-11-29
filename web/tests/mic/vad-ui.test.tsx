import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import MicDemo from '../../src/mic/MicDemo'
import { useMic } from '../../src/mic/useMic'
import { clearWave, getWave } from '../../src/state/wave'

const { mic: copy } = content

// A stand-in track: stop() is recorded, and end() plays the browser or OS ending the capture.
const track = () => {
  const onEnded: (() => void)[] = []
  return {
    stop: vi.fn(),
    addEventListener: (_type: string, fn: () => void) => void onEnded.push(fn),
    end: () => onEnded.forEach((fn) => fn()),
  }
}

// A stand-in microphone: two tracks, and an analyser whose signal is a constant, so its RMS is `amp`.
const mic = {
  amp: 0,
  tracks: [] as ReturnType<typeof track>[],
  close: vi.fn(),
  gum: vi.fn(),
  contexts: 0,
  io: null as null | ((entries: { isIntersecting: boolean }[]) => void),
}

const setMediaDevices = (value: unknown) =>
  Object.defineProperty(navigator, 'mediaDevices', { value, configurable: true })

beforeEach(() => {
  vi.useFakeTimers()
  mic.amp = 0
  mic.tracks = [track(), track()]
  mic.close = vi.fn().mockResolvedValue(undefined)
  mic.gum = vi.fn().mockResolvedValue({ getTracks: () => mic.tracks })
  mic.contexts = 0
  mic.io = null
  setMediaDevices({ getUserMedia: mic.gum })
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        mic.contexts++
      }
      createMediaStreamSource = () => ({ connect: (n: unknown) => n })
      createAnalyser = () => ({ fftSize: 0, getFloatTimeDomainData: (b: Float32Array) => b.fill(mic.amp) })
      resume = () => Promise.resolve()
      close = mic.close
    },
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        mic.io = cb
      }
      observe = vi.fn()
      disconnect = vi.fn()
    },
  )
})
afterEach(() => {
  clearWave()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'mediaDevices')
})

const flush = () => act(async () => {})
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await flush()
}
const word = () => document.querySelector('.mic__word')?.textContent
const trackStops = () => mic.tracks.map((t) => t.stop.mock.calls.length)

describe('MicDemo', () => {
  it('offers the demo, with its caption, and does not touch the microphone until asked', () => {
    render(<MicDemo />)
    expect(screen.getByRole('button', { name: 'Try it: nothing leaves your browser' })).toBeVisible()
    expect(screen.getByText(copy.caption)).toBeVisible()
    expect(mic.gum).not.toHaveBeenCalled()
    expect(getWave()).toBeNull()
  })

  it('keeps the strings it was specified with', () => {
    expect(copy.cta).toBe('Try it: nothing leaves your browser')
    expect(copy.blocked).toBe('Mic blocked, showing a demo signal')
    expect(copy.caption).toBe(
      'Simple in-browser voice detection. MeetAssist itself uses Silero VAD with whisper.cpp / IndicConformer.',
    )
  })

  it('has a polite live region for the state, present from the start', () => {
    render(<MicDemo />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('listens: asks for audio only, shows silence, then speech and a segment count, and feeds the field', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    expect(mic.gum).toHaveBeenCalledWith({ audio: true })
    expect(screen.getByRole('status')).toHaveTextContent('listening')
    await tick(200)
    expect(word()).toBe('silence')
    expect(screen.getByText(/· 0 segments/)).toBeInTheDocument()

    mic.amp = 0.1 // -20 dBFS
    await tick(400)
    expect(word()).toBe('speech')
    expect(screen.getByText(/· 1 segment\b/)).toBeInTheDocument()
    expect(getWave()).not.toBeNull()
    expect(Math.max(...getWave()!)).toBeGreaterThan(0.5)

    mic.amp = 0
    await tick(1000)
    expect(word()).toBe('silence')
    expect(screen.getByText(/· 1 segment\b/)).toBeInTheDocument()
  })

  it('lists each speech segment with its start and length, live, and keeps the newest three', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    const rows = () => screen.queryAllByRole('listitem').map((li) => li.textContent)
    expect(screen.getByRole('list', { name: copy.segments })).toBeInTheDocument()
    expect(rows()).toEqual([])
    mic.amp = 0.1
    await tick(500) // speech is running: the segment is listed while it is still open
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toMatch(/^0:00\.\d · \d\.\d s$/)
    for (let i = 0; i < 5; i++) {
      mic.amp = 0
      await tick(700)
      mic.amp = 0.1
      await tick(500)
    }
    expect(rows()).toHaveLength(3)
    expect(screen.getByText(/· 6 segments/)).toBeInTheDocument() // the status line counts them all
    expect(rows().at(-1)).toMatch(/^0:0[3-9]\.\d · \d\.\d s$/) // the newest is last
  })

  it('draws a level meter that follows the signal', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    const bars = () => [...document.querySelectorAll<HTMLElement>('.mic__meter span')].map((b) => b.style.transform)
    expect(bars()).toHaveLength(28)
    mic.amp = 0.1
    await tick(200)
    expect(bars().at(-1)).toBe('scaleY(0.8)') // -20 dBFS on the -60..-10 scale
    expect(bars()[0]).toBe('scaleY(0.06)') // the oldest is still the floor
  })

  it('samples at most 30 times a second', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    mic.amp = 0.1
    await tick(1000)
    const loud = [...getWave()!].filter((v) => v > 0).length
    expect(loud).toBeLessThanOrEqual(31)
    expect(loud).toBeGreaterThan(20)
  })

  it('stop() stops every track, closes the audio context and clears the field', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    mic.amp = 0.1
    await tick(300)
    await press(copy.stop)
    expect(trackStops()).toEqual([1, 1])
    expect(mic.close).toHaveBeenCalledTimes(1)
    expect(getWave()).toBeNull()
    expect(screen.getByRole('button', { name: copy.cta })).toBeVisible()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('releases the microphone when it unmounts', async () => {
    const { unmount } = render(<MicDemo />)
    await press(copy.cta)
    unmount()
    expect(trackStops()).toEqual([1, 1])
    expect(mic.close).toHaveBeenCalledTimes(1)
    expect(getWave()).toBeNull()
  })

  it('releases the microphone when its chapter leaves the viewport', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    act(() => mic.io!([{ isIntersecting: true }]))
    expect(trackStops()).toEqual([0, 0])
    act(() => mic.io!([{ isIntersecting: false }]))
    expect(trackStops()).toEqual([1, 1])
    expect(mic.close).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: copy.cta })).toBeVisible()
  })

  it('goes by the newest visibility entry when the observer batches several', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    act(() => mic.io!([{ isIntersecting: false }, { isIntersecting: true }]))
    expect(trackStops()).toEqual([0, 0])
    act(() => mic.io!([{ isIntersecting: true }, { isIntersecting: false }]))
    expect(trackStops()).toEqual([1, 1])
  })

  it('goes back to the start button when the capture is ended from outside', async () => {
    render(<MicDemo />)
    await press(copy.cta)
    act(() => mic.tracks[1].end())
    expect(trackStops()).toEqual([1, 1])
    expect(screen.getByRole('button', { name: copy.cta })).toBeVisible()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(getWave()).toBeNull()
  })

  it('denied permission falls back to demo: says so, runs a looped signal, and does not throw', async () => {
    mic.gum.mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'))
    render(<MicDemo />)
    await press(copy.cta)
    expect(screen.getByText('Mic blocked, showing a demo signal')).toBeVisible()
    expect(mic.contexts).toBe(0)

    await tick(1500) // the demo signal's first utterance
    expect(word()).toBe('speech')
    expect(screen.getByText(/· 1 segment\b/)).toBeInTheDocument()
    expect(getWave()).not.toBeNull()
    await tick(6000)
    expect(screen.getByText(/segments\b/)).toBeInTheDocument() // it keeps looping
  })

  it('treats a missing microphone like a blocked one, without throwing', async () => {
    mic.gum.mockRejectedValue(new DOMException('No device', 'NotFoundError'))
    render(<MicDemo />)
    await press(copy.cta)
    expect(screen.getByText(copy.unavailable)).toBeVisible()
    await tick(1500)
    expect(word()).toBe('speech')
    expect(screen.getByText(/· 1 segment\b/)).toBeInTheDocument()
  })

  it('without getUserMedia it is unsupported and shows the demo signal', async () => {
    setMediaDevices(undefined)
    render(<MicDemo />)
    await press(copy.cta)
    expect(screen.getByText(copy.unavailable)).toBeVisible()
    await tick(1500)
    expect(getWave()).not.toBeNull()
  })

  it('stops the demo signal too: stop, unmount and leaving the viewport all end it', async () => {
    mic.gum.mockRejectedValue(new DOMException('x', 'NotAllowedError'))
    const { unmount } = render(<MicDemo />)
    await press(copy.cta)
    await tick(500)
    expect(getWave()).not.toBeNull()
    act(() => mic.io!([{ isIntersecting: false }]))
    expect(getWave()).toBeNull()
    expect(screen.getByRole('button', { name: copy.cta })).toBeVisible()
    await press(copy.cta)
    await tick(500)
    expect(getWave()).not.toBeNull()
    unmount()
    expect(getWave()).toBeNull()
  })

  it('stops a microphone that was granted after the visitor had already stopped', async () => {
    let grant!: (s: unknown) => void
    mic.gum.mockReturnValue(new Promise((r) => (grant = r)))
    render(<MicDemo />)
    await press(copy.cta)
    expect(screen.getByRole('status')).toHaveTextContent(copy.asking)
    await press(copy.stop) // while the permission prompt is still open
    await act(async () => grant({ getTracks: () => mic.tracks }))
    expect(trackStops()).toEqual([1, 1])
    expect(mic.contexts).toBe(0)
    expect(screen.getByRole('button', { name: copy.cta })).toBeVisible()
    expect(getWave()).toBeNull()
  })

  it('stops a microphone that was granted after the component had already unmounted', async () => {
    let grant!: (s: unknown) => void
    mic.gum.mockReturnValue(new Promise((r) => (grant = r)))
    const { unmount } = render(<MicDemo />)
    await press(copy.cta)
    unmount() // the visitor ignored the prompt, then left
    await act(async () => grant({ getTracks: () => mic.tracks }))
    expect(trackStops()).toEqual([1, 1])
    expect(mic.contexts).toBe(0)
  })

  it('does not leak the stream when the audio context cannot be made', async () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('no audio')
        }
      },
    )
    render(<MicDemo />)
    await press(copy.cta)
    expect(trackStops()).toEqual([1, 1])
    expect(screen.getByText(copy.unavailable)).toBeVisible()
  })
})

describe('useMic', () => {
  it('goes idle -> asking -> live, exposes the analyser, and stop() releases everything', async () => {
    const { result } = renderHook(() => useMic())
    expect(result.current.state).toBe('idle')
    expect(result.current.analyser).toBeNull()
    let started!: Promise<void>
    act(() => {
      started = result.current.start()
    })
    expect(result.current.state).toBe('asking')
    await act(() => started)
    expect(result.current.state).toBe('live')
    expect(result.current.analyser).not.toBeNull()

    act(() => result.current.stop())
    expect(trackStops()).toEqual([1, 1])
    expect(mic.close).toHaveBeenCalledTimes(1)
    expect(result.current.state).toBe('idle')
    expect(result.current.analyser).toBeNull()
  })

  it('goes idle and releases everything when a track ends on its own', async () => {
    const { result } = renderHook(() => useMic())
    await act(() => result.current.start())
    act(() => mic.tracks[0].end())
    expect(trackStops()).toEqual([1, 1])
    expect(mic.close).toHaveBeenCalledTimes(1)
    expect(result.current.state).toBe('idle')
    expect(result.current.analyser).toBeNull()
  })

  it('goes live without waiting for the audio context to finish resuming', async () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        createMediaStreamSource = () => ({ connect: (n: unknown) => n })
        createAnalyser = () => ({ fftSize: 0 })
        resume = () => new Promise<void>(() => {}) // Safari can leave this pending
        close = mic.close
      },
    )
    const { result } = renderHook(() => useMic())
    await act(() => result.current.start())
    expect(result.current.state).toBe('live')
    expect(result.current.analyser).not.toBeNull()
  })

  it('reports denied for NotAllowedError and keeps no stream', async () => {
    mic.gum.mockRejectedValue(new DOMException('no', 'NotAllowedError'))
    const { result } = renderHook(() => useMic())
    await act(() => result.current.start())
    expect(result.current.state).toBe('denied')
    expect(result.current.analyser).toBeNull()
  })

  it('reports unsupported when there is no getUserMedia', async () => {
    setMediaDevices({})
    const { result } = renderHook(() => useMic())
    await act(() => result.current.start())
    expect(result.current.state).toBe('unsupported')
  })

  it('stops every track when the tab becomes hidden while live', async () => {
    const { result } = renderHook(() => useMic())
    await act(() => result.current.start())
    expect(result.current.state).toBe('live')
    try {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
      })
      expect(trackStops()).toEqual([1, 1])
      expect(result.current.state).toBe('idle')
    } finally {
      Reflect.deleteProperty(document, 'visibilityState')
    }
  })

  it('stop() with nothing running is harmless', () => {
    const { result } = renderHook(() => useMic())
    expect(() => act(() => result.current.stop())).not.toThrow()
    expect(result.current.state).toBe('idle')
  })
})
