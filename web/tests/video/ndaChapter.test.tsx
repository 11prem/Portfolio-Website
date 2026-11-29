import { render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProjectChapter from '../../src/chapters/ProjectChapter'
import { project } from '../../src/chapters/Chapter'
import type { VideoAsset } from '../../src/content.types'

const asset: VideoAsset = { webm: '/video/x.webm', mp4: '/video/x.mp4', poster: '/video/x.jpg', label: 'Clip' }

afterEach(() => {
  delete project('agents').video
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ProjectChapter video', () => {
  it('an NDA project given a video still renders no <video> in its chapter', () => {
    expect(project('agents').nda).toBe(true)
    project('agents').video = asset
    render(<ProjectChapter id="agents" bias="left" onOpen={() => {}} />)
    expect(document.querySelector('video')).toBeNull()
    expect(document.querySelector('.screen-slot')).toBeNull()
  })

  it('a public project with a video renders it (poster first, the lazy plane after)', async () => {
    expect(project('uomi').nda).toBeFalsy()
    render(<ProjectChapter id="uomi" bias="right" onOpen={() => {}} />)
    await waitFor(() => expect(document.querySelector('.screen-slot video')).not.toBeNull(), { timeout: 10_000 })
  }, 20_000)

  it('its video holds still while a project panel is open over it (paused)', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    let seen: IntersectionObserverCallback = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          seen = cb
        }
        observe() {}
        disconnect() {}
      },
    )
    const { rerender } = render(<ProjectChapter id="uomi" bias="right" onOpen={() => {}} paused />)
    await waitFor(() => expect(document.querySelector('.screen-slot video')).not.toBeNull(), { timeout: 10_000 }) // the plane is a lazy chunk; its first import transforms the motion library, slow under a parallel run
    seen([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    expect(play).not.toHaveBeenCalled()
    rerender(<ProjectChapter id="uomi" bias="right" onOpen={() => {}} />)
    seen([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    expect(play).toHaveBeenCalledTimes(1)
  }, 20_000)
})
