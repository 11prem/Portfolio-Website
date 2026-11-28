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
    expect(location.hash).toBe('')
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
    expect(document.documentElement.style.overflow).toBe('')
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
