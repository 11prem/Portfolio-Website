import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'

const ORDER = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']

beforeEach(() => {
  history.replaceState(null, '', '/')
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null) // no WebGL: the static path
})
afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.style.overflow = ''
})

describe('App', () => {
  it('renders the nine chapters in film order, each labelled and focusable as a jump target', () => {
    render(<App />)
    const sections = [...document.querySelectorAll('main > section')]
    expect(sections.map((s) => s.id)).toEqual(ORDER)
    for (const s of sections) {
      expect(s.getAttribute('data-chapter')).toBe(s.id)
      expect(s.getAttribute('tabindex')).toBe('-1')
      const label = document.getElementById(s.getAttribute('aria-labelledby') ?? '')
      expect(label?.textContent, s.id).toBeTruthy()
    }
  })

  it('has one h1: the name and title', () => {
    render(<App />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('Prem B, AI Engineer')
  })

  it('locks page scroll while the loader shows and releases it once the loader is done', async () => {
    render(<App />)
    expect(document.documentElement.style.overflow).toBe('hidden')
    await waitFor(() => expect(screen.queryByRole('progressbar', { name: 'Loading' })).toBeNull(), { timeout: 10_000 })
    // The loader leaves the DOM in one commit; the lock is released by an effect cleanup React runs just after it.
    // Reading the style at the instant the node disappears races that cleanup, so wait for the release itself.
    await waitFor(() => expect(document.documentElement.style.overflow).toBe(''))
  }, 20_000) // the loader's 700 ms wipe stretches under a loaded parallel run

  it('marks the field as off when WebGL is unavailable', async () => {
    render(<App />)
    await waitFor(() => expect(document.querySelector('main')).toHaveAttribute('data-field', 'off'))
  })

  it('"Open project" in a chapter opens that project panel', async () => {
    render(<App />)
    const agents = document.getElementById('agents')!
    fireEvent.click(within(agents).getByRole('button', { name: /open project/i }))
    const d = await screen.findByRole('dialog', {}, { timeout: 10_000 }) // lazy chunk: motion transforms on first import
    expect(within(d).getByRole('heading', { name: 'Multi-agent code generation' })).toBeInTheDocument()
  }, 20_000)

  it('never shows the AARCS illustration or links on NDA chapters', () => {
    render(<App />)
    expect(document.querySelector('img[src*="AARCS"]')).toBeNull()
    for (const id of ['agents', 'migration']) expect(document.getElementById(id)!.querySelectorAll('a, img, video')).toHaveLength(0)
  })
})
