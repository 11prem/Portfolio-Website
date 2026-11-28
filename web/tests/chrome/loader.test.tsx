import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Loader from '../../src/chrome/Loader'
import { mockReducedMotion } from './motion'

let motion: ReturnType<typeof mockReducedMotion>

describe('Loader', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    motion = mockReducedMotion(false)
  })
  afterEach(() => {
    vi.useRealTimers()
    motion.restore()
  })

  it('shows a three-digit counter for the given progress', () => {
    render(<Loader progress={0.42} onDone={() => {}} />)
    expect(screen.getByText('042')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Loading' })).toHaveAttribute('aria-valuenow', '42')
  })

  it('starts at 000 and clamps out-of-range and NaN input', () => {
    const { rerender } = render(<Loader progress={0} onDone={() => {}} />)
    expect(screen.getByText('000')).toBeInTheDocument()
    rerender(<Loader progress={Number.NaN} onDone={() => {}} />)
    expect(screen.getByText('000')).toBeInTheDocument()
    rerender(<Loader progress={-3} onDone={() => {}} />)
    expect(screen.getByText('000')).toBeInTheDocument()
  })

  it('never counts backwards', () => {
    const { rerender } = render(<Loader progress={0.6} onDone={() => {}} />)
    rerender(<Loader progress={0.3} onDone={() => {}} />)
    expect(screen.getByText('060')).toBeInTheDocument()
    rerender(<Loader progress={0.75} onDone={() => {}} />)
    expect(screen.getByText('075')).toBeInTheDocument()
  })

  it('does not exit before the counter is complete', () => {
    const onDone = vi.fn()
    render(<Loader progress={0.99} onDone={onDone} />)
    act(() => void vi.advanceTimersByTime(5_000))
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('data-leaving')
    expect(onDone).not.toHaveBeenCalled()
  })

  it('wipes out at 1, then calls onDone once and unmounts', () => {
    const onDone = vi.fn()
    const { rerender } = render(<Loader progress={0.5} onDone={onDone} />)
    const bar = screen.getByRole('progressbar')
    rerender(<Loader progress={1} onDone={onDone} />)
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(bar).toHaveAttribute('data-leaving')
    act(() => void vi.advanceTimersByTime(699))
    expect(onDone).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(bar).not.toBeInTheDocument()
  })

  it('does not restart the exit when the parent re-renders with a new onDone', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(<Loader progress={1} onDone={first} />)
    act(() => void vi.advanceTimersByTime(400))
    rerender(<Loader progress={1} onDone={second} />)
    act(() => void vi.advanceTimersByTime(300))
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('under reduced motion exits within 150 ms instead of wiping', () => {
    motion.set(true)
    const onDone = vi.fn()
    render(<Loader progress={1} onDone={onDone} />)
    act(() => void vi.advanceTimersByTime(150))
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('calls onDone exactly once even if reduced motion flips after it has finished', () => {
    const onDone = vi.fn()
    render(<Loader progress={1} onDone={onDone} />)
    act(() => void vi.advanceTimersByTime(700))
    expect(onDone).toHaveBeenCalledTimes(1)

    motion.set(true)
    act(() => void vi.advanceTimersByTime(1_000))
    motion.set(false)
    act(() => void vi.advanceTimersByTime(1_000))
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a flip to reduced motion mid-wipe finishes once, on the shorter fade', () => {
    const onDone = vi.fn()
    render(<Loader progress={1} onDone={onDone} />)
    act(() => void vi.advanceTimersByTime(300))
    motion.set(true)
    act(() => void vi.advanceTimersByTime(120))
    expect(onDone).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(5_000))
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})
