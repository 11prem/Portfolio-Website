import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProjectChapter from '../../src/chapters/ProjectChapter'
import { project } from '../../src/chapters/Chapter'
import type { VideoAsset } from '../../src/content.types'

const asset: VideoAsset = { webm: '/video/x.webm', mp4: '/video/x.mp4', poster: '/video/x.jpg', label: 'Clip' }

afterEach(() => {
  delete project('agents').video
  vi.restoreAllMocks()
})

describe('ProjectChapter video', () => {
  it('an NDA project given a video still renders no <video> in its chapter', () => {
    expect(project('agents').nda).toBe(true)
    project('agents').video = asset
    render(<ProjectChapter id="agents" bias="left" onOpen={() => {}} />)
    expect(document.querySelector('video')).toBeNull()
    expect(document.querySelector('.screen-slot')).toBeNull()
  })

  it('a public project with a video renders it', () => {
    expect(project('uomi').nda).toBeFalsy()
    render(<ProjectChapter id="uomi" bias="right" onOpen={() => {}} />)
    expect(document.querySelector('.screen-slot video')).not.toBeNull()
  })
})
