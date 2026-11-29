import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import Static from '../../src/a11y/Static'
import { ORDER } from '../../src/chapters/Chapter'
import { setBounds } from '../../src/state/progress'

const setScrollY = (y: number) => Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true })
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
const imgs = () => [...document.querySelectorAll<HTMLImageElement>('.static__img')]
const on = () => imgs().filter((i) => i.hasAttribute('data-on')).map((i) => i.dataset.chapter)

afterEach(() => setScrollY(0))

describe('Static', () => {
  it('shows the intro still, decorative and eager; the next chapter is mounted but hidden and lazy', () => {
    setBounds(ORDER.map((id, i) => ({ id, start: i * 1000, end: (i + 1) * 1000 })))
    render(<Static />)
    expect(on()).toEqual(['intro'])
    expect(imgs().map((i) => i.dataset.chapter)).toEqual(['intro', 'agents'])
    expect(document.querySelector('.static')).toHaveAttribute('aria-hidden', 'true')
    const [intro, agents] = imgs()
    expect(intro).toHaveAttribute('alt', '')
    expect(intro).toHaveAttribute('src', '/stills/intro.webp')
    expect(intro).toHaveAttribute('loading', 'eager')
    expect(agents).toHaveAttribute('loading', 'lazy')
  })

  it('offers the portrait still on portrait screens, with the landscape img as the fallback', () => {
    setBounds(ORDER.map((id, i) => ({ id, start: i * 1000, end: (i + 1) * 1000 })))
    render(<Static />)
    const source = imgs()[0].previousElementSibling
    expect(source).toHaveAttribute('media', '(orientation: portrait)')
    expect(source).toHaveAttribute('srcset', '/stills/intro-portrait.webp')
    expect(imgs()[0].parentElement?.localName).toBe('picture')
  })

  it('preloads the intro still, the portrait one by media, as soon as the fallback mounts', () => {
    setBounds(ORDER.map((id, i) => ({ id, start: i * 1000, end: (i + 1) * 1000 })))
    render(<Static />)
    const preloads = [...document.head.querySelectorAll('link[rel="preload"][as="image"]')].map((l) => [l.getAttribute('href'), l.getAttribute('media')])
    expect(preloads).toEqual([
      ['/stills/intro-portrait.webp', '(orientation: portrait)'],
      ['/stills/intro.webp', '(orientation: landscape)'],
    ])
  })

  it('marks the film data-wordmark only when the intro still fails to load (chapters.css then restores the DOM wordmark)', () => {
    setBounds(ORDER.map((id, i) => ({ id, start: i * 1000, end: (i + 1) * 1000 })))
    render(<Static />)
    const film = document.querySelector('.static')!
    fireEvent.error(imgs()[1]) // another chapter's still failing is not the wordmark's concern
    expect(film).not.toHaveAttribute('data-wordmark')
    fireEvent.error(imgs()[0])
    expect(film).toHaveAttribute('data-wordmark')
  })

  it('follows the scroll: the chapter in view fades in, earlier ones stay mounted', async () => {
    setBounds(ORDER.map((id, i) => ({ id, start: i * 1000, end: (i + 1) * 1000 })))
    const { unmount } = render(<Static />)
    setScrollY(1000) // top of agents
    await act(async () => {
      window.dispatchEvent(new Event('scroll'))
      await frame()
    })
    expect(on()).toEqual(['agents'])
    expect(imgs().map((i) => i.dataset.chapter)).toEqual(['intro', 'agents', 'meetassist'])
    unmount()
  })
})

describe('stills on disk', () => {
  const files = ORDER.flatMap((id) => [`${id}.webp`, `${id}-portrait.webp`])
  it.each(files)('%s exists and is within the 120 KB budget (the panel also reads agents and migration)', (name) => {
    const file = join(process.cwd(), 'public', 'stills', name) // vitest runs from web/
    expect(existsSync(file)).toBe(true)
    expect(statSync(file).size).toBeLessThanOrEqual(120 * 1024)
  })
})
