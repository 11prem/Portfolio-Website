import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const scrollTo = vi.fn()
vi.mock('../../src/scroll/useSmoothScroll', () => ({ useSmoothScroll: () => ({ scrollTo }) }))

import Nav from '../../src/chrome/Nav'
import { content } from '../../src/content'
import { FakeResizeObserver } from './motion'

describe('Nav', () => {
  beforeEach(() => {
    scrollTo.mockClear()
    vi.stubGlobal('ResizeObserver', FakeResizeObserver) // smooth-scroll branch; the native branch is covered in jump.test
  })
  afterEach(() => vi.unstubAllGlobals())

  it('opens the résumé in a new tab, from content', () => {
    render(<Nav />)
    const link = screen.getByRole('link', { name: 'Résumé' })
    expect(link).toHaveAttribute('href', content.person.resume)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener')
  })

  it('email is a mailto link built from content', () => {
    render(<Nav />)
    expect(screen.getByRole('link', { name: 'Email' })).toHaveAttribute('href', `mailto:${content.person.email}`)
  })

  it('has the wordmark and in-page links to Work and About', () => {
    render(<Nav />)
    expect(screen.getByRole('link', { name: content.person.name })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '#agents')
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about')
  })

  it('smooth-scrolls in-page links; the wordmark goes to the top', () => {
    render(<Nav />)
    fireEvent.click(screen.getByRole('link', { name: 'Work' }))
    expect(scrollTo).toHaveBeenLastCalledWith('#agents')
    fireEvent.click(screen.getByRole('link', { name: content.person.name }))
    expect(scrollTo).toHaveBeenLastCalledWith(0)
  })

  it('leaves modified clicks to the browser (new tab, etc.)', () => {
    render(<Nav />)
    fireEvent.click(screen.getByRole('link', { name: 'About' }), { ctrlKey: true })
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('does not hijack the résumé or email links', () => {
    render(<Nav />)
    // Record whether the app's handlers cancelled the click, then cancel it ourselves so jsdom doesn't try to navigate.
    const prevented: boolean[] = []
    const spy = (e: Event) => {
      prevented.push(e.defaultPrevented)
      e.preventDefault()
    }
    document.addEventListener('click', spy)
    fireEvent.click(screen.getByRole('link', { name: 'Résumé' }))
    fireEvent.click(screen.getByRole('link', { name: 'Email' }))
    document.removeEventListener('click', spy)
    expect(prevented).toEqual([false, false])
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
