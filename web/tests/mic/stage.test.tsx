import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { waveLayout } from '../../src/field/chapterShapes'

// The real canvas needs WebGL; this stand-in records the props FieldStage hands it.
const seen = vi.hoisted(() => ({ canvas: null as null | { wave?: unknown } }))
vi.mock('../../src/field/FieldCanvas', () => ({
  default: (p: { wave?: unknown }) => {
    seen.canvas = p
    return null
  },
}))
vi.mock('../../src/field/chapterShapes', async (orig) => ({
  ...(await orig<typeof import('../../src/field/chapterShapes')>()),
  buildChapterShapes: () => ({}),
}))

import FieldStage from '../../src/field/FieldStage'

describe('the field stage and the mic demo', () => {
  it('hands the canvas the waveform layout for the current viewport, so the live bars land where the shape sits', async () => {
    render(<FieldStage onReady={() => {}} onLost={() => {}} />)
    await vi.waitFor(() => expect(seen.canvas).not.toBeNull(), { timeout: 4000 })
    expect(seen.canvas!.wave).toEqual(waveLayout({ width: window.innerWidth, height: window.innerHeight }))
  })
})
