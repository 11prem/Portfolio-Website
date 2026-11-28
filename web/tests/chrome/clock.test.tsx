import { act, render, screen } from '@testing-library/react'
import { Profiler } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Clock from '../../src/chrome/Clock'

describe('Clock', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('renders HH:MM IST', () => {
    render(<Clock />)
    expect(screen.getByText(/^\d{2}:\d{2} IST$/)).toBeInTheDocument()
  })

  it('shows Asia/Kolkata time (UTC+5:30) in a <time> with a machine-readable dateTime', () => {
    vi.setSystemTime(new Date('2026-03-01T09:29:30Z'))
    render(<Clock />)
    const t = screen.getByText('14:59 IST')
    expect(t.tagName).toBe('TIME')
    expect(t).toHaveAttribute('datetime', '2026-03-01T09:29:00.000Z')
  })

  it('zero-pads and rolls past midnight IST', () => {
    vi.setSystemTime(new Date('2026-03-01T18:34:30Z')) // 00:04 IST next day
    render(<Clock />)
    expect(screen.getByText('00:04 IST')).toBeInTheDocument()
  })

  it('re-renders on the minute boundary, not every second', () => {
    vi.setSystemTime(new Date('2026-03-01T09:29:30Z'))
    let commits = 0
    render(
      <Profiler id="clock" onRender={() => commits++}>
        <Clock />
      </Profiler>,
    )
    expect(commits).toBe(1) // mount
    expect(vi.getTimerCount()).toBe(1)

    act(() => void vi.advanceTimersByTime(29_999))
    expect(screen.getByText('14:59 IST')).toBeInTheDocument()
    expect(commits).toBe(1) // 30 s in, still the same minute: nothing re-rendered

    act(() => void vi.advanceTimersByTime(1)) // 09:30:00.000 -> 15:00 IST
    expect(screen.getByText('15:00 IST')).toBeInTheDocument()
    expect(commits).toBe(2)

    act(() => void vi.advanceTimersByTime(59_999))
    expect(screen.getByText('15:00 IST')).toBeInTheDocument()
    expect(commits).toBe(2)
    act(() => void vi.advanceTimersByTime(1))
    expect(screen.getByText('15:01 IST')).toBeInTheDocument()
    expect(commits).toBe(3)
    expect(vi.getTimerCount()).toBe(1)
  })

  it('aligns to the boundary when started mid-second', () => {
    vi.setSystemTime(new Date('2026-03-01T09:29:59.900Z'))
    render(<Clock />)
    act(() => void vi.advanceTimersByTime(100)) // 09:30:00.000 -> 15:00
    expect(screen.getByText('15:00 IST')).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(59_900)) // 09:30:59.900 -> still 15:00
    expect(screen.getByText('15:00 IST')).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(100)) // 09:31:00.000 -> 15:01
    expect(screen.getByText('15:01 IST')).toBeInTheDocument()
  })

  it('stops ticking when unmounted', () => {
    const { unmount } = render(<Clock />)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
