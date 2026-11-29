import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ProjectPanel from '../src/panel/ProjectPanel'
import { usePanelRoute } from '../src/panel/usePanelRoute'

function Harness() {
  const { openId, open, close } = usePanelRoute()
  return (
    <>
      <button onClick={() => open('uomi')}>Open UOMi</button>
      <button onClick={() => open('agents')}>Open agents</button>
      <ProjectPanel id={openId} onClose={close} />
    </>
  )
}

const dialog = () => screen.queryByRole('dialog')

beforeEach(() => history.replaceState(null, '', '/'))
afterEach(() => {
  history.replaceState(null, '', '/')
  document.documentElement.style.overflow = ''
  vi.restoreAllMocks()
})

describe('project panel', () => {
  it("open('uomi') shows a modal dialog headed UOMi and sets the deep link", async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open UOMi' }))
    const d = await screen.findByRole('dialog')
    expect(d).toHaveAttribute('aria-modal', 'true')
    expect(within(d).getByRole('heading', { name: 'UOMi' })).toBeInTheDocument()
    expect(location.hash).toBe('#project=uomi')
  })

  it('Escape closes it and focus returns to the trigger', async () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open UOMi' })
    trigger.focus()
    fireEvent.click(trigger)
    await screen.findByRole('dialog')
    expect(document.activeElement).not.toBe(trigger)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() => expect(dialog()).toBeNull())
    expect(document.activeElement).toBe(trigger)
    await waitFor(() => expect(location.hash).toBe(''))
  })

  it('a malformed hash (#project=%) renders the page with no dialog and does not throw', () => {
    history.replaceState(null, '', '/#project=%')
    expect(() => render(<Harness />)).not.toThrow()
    expect(dialog()).toBeNull()
  })

  it('a deep-linked panel returns focus to its chapter button on Escape, not to body', async () => {
    history.replaceState(null, '', '/#project=uomi')
    render(
      <>
        <main>
          <section id="uomi">
            <button type="button" className="open">Open project</button>
          </section>
        </main>
        <Harness />
      </>,
    )
    await screen.findByRole('dialog')
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() => expect(dialog()).toBeNull())
    expect(document.activeElement).not.toBe(document.body)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open project' }))
  })

  it('closing a panel pops its own history entry (history.back) instead of replacing it', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open UOMi' }))
    await screen.findByRole('dialog')
    const replace = vi.spyOn(history, 'replaceState')
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() => expect(location.hash).toBe(''))
    expect(replace).not.toHaveBeenCalled()
    await waitFor(() => expect(dialog()).toBeNull())
  })

  it('loading with #project=meetassist opens that panel', async () => {
    history.replaceState(null, '', '/#project=meetassist')
    render(<Harness />)
    const d = await screen.findByRole('dialog')
    expect(within(d).getByRole('heading', { name: 'MeetAssist' })).toBeInTheDocument()
  })

  it('ignores an unknown project id in the hash', () => {
    history.replaceState(null, '', '/#project=nope')
    render(<Harness />)
    expect(dialog()).toBeNull()
  })

  it('an NDA panel has no links', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open agents' }))
    const d = await screen.findByRole('dialog')
    expect(within(d).queryAllByRole('link')).toHaveLength(0)
    expect(d.querySelectorAll('a, video')).toHaveLength(0)
  })

  it('an NDA panel is typography only: title, summary, story, what I built, stack, and no image at all', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open agents' }))
    const d = await screen.findByRole('dialog')
    expect(d.querySelectorAll('img, picture, video, canvas')).toHaveLength(0)
    expect(within(d).getByRole('heading', { level: 2 })).toBeInTheDocument()
    expect(within(d).getByRole('heading', { name: 'What I built' })).toBeInTheDocument()
    expect(within(d).getByRole('heading', { name: 'Stack' })).toBeInTheDocument()
  })

  it('a public panel shows its links', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open UOMi' }))
    const d = await screen.findByRole('dialog')
    expect(within(d).getByRole('link', { name: 'Download the APK' })).toHaveAttribute(
      'href',
      'https://github.com/11prem/UOMi/releases',
    )
  })

  it('traps Tab inside the dialog', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open UOMi' }))
    const d = await screen.findByRole('dialog')
    const focusables = d.querySelectorAll<HTMLElement>('a[href], button')
    const [first, last] = [focusables[0], focusables[focusables.length - 1]]
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('locks page scroll while open and restores the scroll position on close', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    Object.defineProperty(window, 'scrollY', { value: 500, configurable: true })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open UOMi' }))
    await screen.findByRole('dialog')
    expect(document.documentElement.style.overflow).toBe('hidden')
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() => expect(dialog()).toBeNull())
    await waitFor(() => expect(document.documentElement.style.overflow).toBe('')) // released by an effect cleanup after the commit that removed the dialog
    expect(scrollTo).toHaveBeenCalledWith(0, 500)
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  })

  it('the browser Back button closes it', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open UOMi' }))
    await screen.findByRole('dialog')
    act(() => {
      history.replaceState(null, '', '/')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await waitFor(() => expect(dialog()).toBeNull())
  })
})
