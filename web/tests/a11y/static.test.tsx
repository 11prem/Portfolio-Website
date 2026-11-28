import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { act, render } from '@testing-library/react'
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
  it.each(ORDER)('%s.webp exists and is within the 120 KB budget (the panel also reads agents and migration)', (id) => {
    const file = join(process.cwd(), 'public', 'stills', `${id}.webp`) // vitest runs from web/
    expect(existsSync(file)).toBe(true)
    expect(statSync(file).size).toBeLessThanOrEqual(120 * 1024)
  })
})
