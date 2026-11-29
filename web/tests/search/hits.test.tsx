import { act, render, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import { getHits, setHits, useHits } from '../../src/state/hits'

// The real canvas needs WebGL; this stand-in records the props FieldStage hands it.
const seen = vi.hoisted(() => ({
  canvas: null as null | { hits: { index: number; score: number }[] },
  corpusArg: undefined as unknown,
}))
vi.mock('../../src/field/FieldCanvas', () => ({
  default: (p: { hits: { index: number; score: number }[] }) => {
    seen.canvas = p
    return null
  },
}))
vi.mock('../../src/field/chapterShapes', async (orig) => ({
  ...(await orig<typeof import('../../src/field/chapterShapes')>()),
  buildChapterShapes: (_n: number, _c: unknown, corpus: unknown) => {
    seen.corpusArg = corpus
    return {}
  },
}))
vi.mock('../../src/search/corpus.json', () => ({
  default: { model: 'test', dim: 4, items: [{ id: 'agents-1', target: 'agents', text: 't', vec: [1, 0, 0, 0], pos: [1, 2, 3] }] },
}))

import FieldStage from '../../src/field/FieldStage'

afterEach(() => act(() => setHits([])))

const id = (i: number) => content.passages[i].id
const mountStage = async () => {
  render(<FieldStage onReady={() => {}} onLost={() => {}} />)
  await vi.waitFor(() => expect(seen.canvas).not.toBeNull(), { timeout: 4000 })
}

describe('hits store', () => {
  it('starts empty, notifies subscribers and keeps a stable snapshot between changes', () => {
    const { result } = renderHook(() => useHits())
    expect(result.current).toEqual([])
    const hits = [{ id: 'meet-2', score: 0.61 }]
    act(() => setHits(hits))
    expect(result.current).toEqual(hits)
    expect(getHits()).toBe(getHits())
  })
})

describe('the field stage', () => {
  it('builds the shapes from the corpus positions', async () => {
    await mountStage()
    expect(seen.corpusArg).toEqual([{ id: 'agents-1', target: 'agents', text: 't', vec: [1, 0, 0, 0], pos: [1, 2, 3] }])
  })

  it('turns store hits into anchor indices and scores on the canvas props', async () => {
    await mountStage()
    expect(seen.canvas!.hits).toEqual([])
    act(() =>
      setHits([
        { id: id(11), score: 0.62 },
        { id: id(3), score: 0.4 },
      ]),
    )
    expect(seen.canvas!.hits).toEqual([
      { index: 11, score: 0.62 },
      { index: 3, score: 0.4 },
    ])
    act(() => setHits([]))
    expect(seen.canvas!.hits).toEqual([])
  })

  it('drops hits for ids that are not passages', async () => {
    await mountStage()
    act(() => setHits([{ id: 'no-such-passage', score: 0.9 }]))
    expect(seen.canvas!.hits).toEqual([])
  })
})
