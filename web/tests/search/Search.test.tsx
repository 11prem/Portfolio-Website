import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import { getHits, setHits } from '../../src/state/hits'

// The engine is a stand-in: these tests are about what the box does with it, not about ranking.
const engine = vi.hoisted(() => ({
  made: 0,
  ready: Promise.resolve('model' as 'model' | 'keyword'),
  search: undefined as unknown as ReturnType<typeof vi.fn>,
}))
vi.mock('../../src/search/search', () => ({
  createSearch: () => {
    engine.made++
    return { ready: engine.ready, search: engine.search, dispose: vi.fn() }
  },
}))

import Search from '../../src/chapters/Search'

const pid = (target: string) => content.passages.find((p) => p.target === target)!.id
const ask = (q: string) => fireEvent.change(screen.getByLabelText('Search the passages'), { target: { value: q } })
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  vi.useFakeTimers()
  engine.made = 0
  engine.ready = Promise.resolve('model')
  engine.search = vi.fn(async () => ({
    mode: 'model' as const,
    hits: [
      { id: pid('resolve'), score: 0.6234 },
      { id: pid('about'), score: 0.4 },
    ],
  }))
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  vi.useRealTimers()
  act(() => setHits([]))
})

describe('Search chapter', () => {
  it('has a visible label for the input and starts no model until the input is focused', () => {
    render(<Search onOpen={() => {}} />)
    const input = screen.getByLabelText('Search the passages')
    expect(input).toBeVisible()
    expect(engine.made).toBe(0)
    fireEvent.focus(input)
    fireEvent.focus(input)
    expect(engine.made).toBe(1)
  })

  it('labels the mode: loading model…, then model', async () => {
    let load!: (m: 'model' | 'keyword') => void
    engine.ready = new Promise((r) => (load = r))
    render(<Search onOpen={() => {}} />)
    fireEvent.focus(screen.getByLabelText('Search the passages'))
    expect(screen.getByText('loading model…')).toBeInTheDocument()
    await act(async () => load('model'))
    expect(screen.getByText('model')).toBeInTheDocument()
  })

  it('shows keyword when the model could not load', async () => {
    engine.ready = Promise.resolve('keyword')
    render(<Search onOpen={() => {}} />)
    fireEvent.focus(screen.getByLabelText('Search the passages'))
    await tick(0)
    expect(screen.getByText('keyword')).toBeInTheDocument()
  })

  it('waits 200 ms after the last keystroke, then lists each passage with its project and a 2-decimal score', async () => {
    render(<Search onOpen={() => {}} />)
    ask('rag')
    await tick(150)
    ask('rag helpdesk')
    await tick(150)
    expect(engine.search).not.toHaveBeenCalled()
    await tick(60)
    expect(engine.search).toHaveBeenCalledTimes(1)
    expect(engine.search).toHaveBeenCalledWith('rag helpdesk')

    const live = document.querySelector('[aria-live="polite"]') as HTMLElement
    const rows = within(live).getAllByRole('button')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent(content.passages.find((p) => p.id === pid('resolve'))!.text)
    expect(rows[0]).toHaveTextContent('Resolve AI')
    expect(rows[0]).toHaveTextContent('0.62')
    expect(rows[1]).toHaveTextContent(content.chapters.about.title)
    expect(rows[1]).toHaveTextContent('0.40')
  })

  it('lights the hits in the field through the store, and clears them with the query', async () => {
    render(<Search onOpen={() => {}} />)
    ask('rag helpdesk')
    await tick(200)
    expect(getHits().map((h) => h.id)).toEqual([pid('resolve'), pid('about')])
    ask('')
    await tick(0)
    expect(getHits()).toEqual([])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('opens the project panel for a project hit, handing over the button for focus return', async () => {
    const onOpen = vi.fn()
    render(<Search onOpen={onOpen} />)
    ask('rag helpdesk')
    await tick(200)
    const row = screen.getAllByRole('button')[0]
    fireEvent.click(row)
    expect(onOpen).toHaveBeenCalledWith('resolve', row)
  })

  it('scrolls to the section for an About hit instead of opening a panel', async () => {
    const onOpen = vi.fn()
    render(
      <>
        <Search onOpen={onOpen} />
        <section id="about" tabIndex={-1} />
      </>,
    )
    ask('rag helpdesk')
    await tick(200)
    fireEvent.click(screen.getAllByRole('button')[1])
    expect(onOpen).not.toHaveBeenCalled()
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it('says so when nothing matches, and drops stale answers that arrive late', async () => {
    let first!: (r: unknown) => void
    engine.search = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => (first = r)))
      .mockResolvedValueOnce({ mode: 'keyword', hits: [] })
    render(<Search onOpen={() => {}} />)
    ask('one')
    await tick(200)
    ask('two')
    await tick(200)
    expect(screen.getByText('No passage matches that.')).toBeInTheDocument()
    await act(async () => first({ mode: 'model', hits: [{ id: pid('resolve'), score: 0.9 }] }))
    expect(screen.queryByRole('button')).toBeNull()
    expect(getHits()).toEqual([])
  })
})
