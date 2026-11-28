import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The lazy stage stands in for the real WebGL chunk; `mode` decides how it behaves.
const stage = vi.hoisted(() => ({ imported: false, mode: 'ready' as 'ready' | 'throw' | 'lost' }))
vi.mock('../../src/field/FieldStage', () => {
  stage.imported = true
  return {
    default: function FakeStage({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
      if (stage.mode === 'throw') throw new Error('no context')
      queueMicrotask(stage.mode === 'lost' ? onLost : onReady)
      return <div data-testid="stage" />
    },
  }
})

import FieldLayer, { loadProgress, type FieldStatus } from '../../src/field/FieldLayer'

const webgl2 = (available: boolean) =>
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(((type: string) => (available && type === 'webgl2' ? { getExtension: () => null } : null)) as never)

beforeEach(() => {
  stage.imported = false
  stage.mode = 'ready'
})
afterEach(() => vi.restoreAllMocks())

describe('FieldLayer', () => {
  it('without WebGL2 reports "off" and never loads the field chunk', async () => {
    webgl2(false)
    const seen: FieldStatus[] = []
    const { container } = render(<FieldLayer onStatus={(s) => seen.push(s)} />)
    await waitFor(() => expect(seen).toEqual(['off']))
    expect(stage.imported).toBe(false)
    expect(container).toBeEmptyDOMElement()
  })

  it('with WebGL2 reports the chunk, then ready once shapes are built', async () => {
    webgl2(true)
    const seen: FieldStatus[] = []
    render(<FieldLayer onStatus={(s) => seen.push(s)} />)
    await waitFor(() => expect(seen).toEqual(['chunk', 'ready']))
    expect(screen.getByTestId('stage')).toBeInTheDocument()
  })

  it('falls back to "off" and unmounts the field when the canvas throws', async () => {
    webgl2(true)
    stage.mode = 'throw'
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const seen: FieldStatus[] = []
    render(<FieldLayer onStatus={(s) => seen.push(s)} />)
    await waitFor(() => expect(seen.at(-1)).toBe('off'))
    expect(screen.queryByTestId('stage')).toBeNull()
  })

  it('falls back to "off" and unmounts the field when the context is lost', async () => {
    webgl2(true)
    stage.mode = 'lost'
    const seen: FieldStatus[] = []
    render(<FieldLayer onStatus={(s) => seen.push(s)} />)
    await waitFor(() => expect(seen.at(-1)).toBe('off'))
    expect(screen.queryByTestId('stage')).toBeNull()
  })
})

describe('loadProgress', () => {
  it('averages fonts ready, the field chunk loaded and the shapes built', () => {
    expect(loadProgress(false, 'loading')).toBe(0)
    expect(loadProgress(true, 'loading')).toBeCloseTo(1 / 3)
    expect(loadProgress(false, 'chunk')).toBeCloseTo(1 / 3)
    expect(loadProgress(true, 'chunk')).toBeCloseTo(2 / 3)
    expect(loadProgress(false, 'ready')).toBeCloseTo(2 / 3)
    expect(loadProgress(true, 'ready')).toBe(1)
  })

  it('counts a missing field as loaded, so the site still opens without WebGL', () => {
    expect(loadProgress(false, 'off')).toBeCloseTo(2 / 3)
    expect(loadProgress(true, 'off')).toBe(1)
  })
})
