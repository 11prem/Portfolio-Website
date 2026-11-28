import { useCallback, useEffect, useRef, useState } from 'react'
import { content } from '../content'
import type { ProjectId } from '../content.types'

const PREFIX = '#project='
const IDS = new Set<string>(content.projects.map((p) => p.id))

function fromHash(): ProjectId | null {
  const { hash } = window.location
  const id = hash.startsWith(PREFIX) ? decodeURIComponent(hash.slice(PREFIX.length)) : ''
  return IDS.has(id) ? (id as ProjectId) : null
}

/**
 * Which project panel is open, mirrored in `#project=<id>` so it can be deep-linked and Back closes it.
 * Closing returns focus to whatever opened the panel and puts the page back where it was.
 */
export function usePanelRoute(): { openId: ProjectId | null; open(id: ProjectId): void; close(): void } {
  const [openId, setOpenId] = useState<ProjectId | null>(fromHash)
  const origin = useRef<{ trigger: HTMLElement | null; y: number } | null>(null)

  useEffect(() => {
    const sync = () => setOpenId(fromHash())
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  // However it closed (button, Escape, Back), restore the scroll position and the opener's focus.
  useEffect(() => {
    if (openId) return
    const o = origin.current
    origin.current = null
    if (!o) return
    if (window.scrollY !== o.y) window.scrollTo(0, o.y)
    o.trigger?.focus({ preventScroll: true })
  }, [openId])

  const open = useCallback((id: ProjectId) => {
    origin.current ??= { trigger: document.activeElement as HTMLElement | null, y: window.scrollY }
    history.pushState(null, '', PREFIX + id)
    setOpenId(id)
  }, [])

  const close = useCallback(() => {
    if (fromHash()) history.replaceState(null, '', window.location.pathname + window.location.search)
    setOpenId(null)
  }, [])

  return { openId, open, close }
}
