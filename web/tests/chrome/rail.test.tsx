import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const scrollTo = vi.fn()
vi.mock('../../src/scroll/useSmoothScroll', () => ({ useSmoothScroll: () => ({ scrollTo }) }))

import ChapterRail from '../../src/chrome/ChapterRail'
import { FakeResizeObserver } from './motion'

const LABELS = ['Index', 'Agents', 'MeetAssist', 'Search', 'UOMi', 'Migration', 'Earlier', 'About', 'Contact']

describe('ChapterRail', () => {
  beforeEach(() => {
    scrollTo.mockClear()
    vi.stubGlobal('ResizeObserver', FakeResizeObserver) // smooth-scroll branch; the native branch is covered in jump.test
  })
  afterEach(() => vi.unstubAllGlobals())

  it('is a nav landmark listing the nine chapters in order', () => {
    render(<ChapterRail active="intro" />)
    const nav = screen.getByRole('navigation', { name: 'Chapters' })
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(LABELS)
  })

  it('marks only the active chapter with aria-current="step"', () => {
    render(<ChapterRail active="search" />)
    const current = screen.getAllByRole('link').filter((a) => a.getAttribute('aria-current'))
    expect(current).toHaveLength(1)
    expect(current[0]).toHaveTextContent('Search')
    expect(current[0]).toHaveAttribute('aria-current', 'step')
  })

  it('clicking a chapter scrolls to it', () => {
    render(<ChapterRail active="intro" />)
    const link = screen.getByRole('link', { name: 'Search' })
    expect(link).toHaveAttribute('href', '#search')
    fireEvent.click(link)
    expect(scrollTo).toHaveBeenCalledWith('#search')
  })

  it('leaves modified clicks to the browser', () => {
    render(<ChapterRail active="intro" />)
    fireEvent.click(screen.getByRole('link', { name: 'Search' }), { metaKey: true })
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('exposes the mobile bar as a labelled progressbar in chapter steps', () => {
    render(<ChapterRail active="search" />)
    const bar = screen.getByRole('progressbar', { name: 'Chapter progress' })
    expect(bar).toHaveAttribute('aria-valuemin', '1')
    expect(bar).toHaveAttribute('aria-valuemax', '9')
    expect(bar).toHaveAttribute('aria-valuenow', '4')
    expect(bar).toHaveAttribute('aria-valuetext', 'Search, 4 of 9')
  })

  it('takes the accent from the active chapter', () => {
    render(<ChapterRail active="migration" />)
    expect(screen.getByRole('navigation', { name: 'Chapters' })).toHaveAttribute('data-chapter', 'migration')
  })
})
