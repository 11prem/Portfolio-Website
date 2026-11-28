import { useCallback, useEffect, useRef, useState } from 'react'
import { content } from '../content'
import type { ProjectId } from '../content.types'

const PREFIX = '#project='
const IDS = new Set<string>(content.projects.map((p) => p.id))

function fromHash(): ProjectId | null {
  const { hash } = window.location
  if (!hash.startsWith(PREFIX)) return null
  let id: string
  try {
    id = decodeURIComponent(hash.slice(PREFIX.length))
  } catch {
    return null // a malformed escape such as a bare "%" typed into the URL
  }
  return IDS.has(id) ? (id as ProjectId) : null
}

type Origin = { trigger: HTMLElement | null; id: ProjectId; y: number }

/**
 * Which project panel is open, mirrored in `#project=<id>` so it can be deep-linked and Back closes it.
 * Closing returns focus to whatever opened the panel and puts the page back where it was.
 */
export function usePanelRoute(): {
  openId: ProjectId | null
  open(id: ProjectId, trigger?: HTMLElement): void
  close(): void
} {
  const [openId, setOpenId] = useState<ProjectId | null>(fromHash)
  const origin = useRef<Origin | null>(null)
  const pushed = useRef(false) // true while the open panel's history entry was pushed by this hook

  useEffect(() => {
    const sync = () => {
      const id = fromHash()
      if (!id) pushed.current = false // Back has already popped the entry we pushed
      setOpenId(id)
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  // However it closed (button, Escape, Back), restore the scroll position and the opener's focus.
  useEffect(() => {
    if (openId) {
      origin.current ??= { trigger: null, id: openId, y: window.scrollY } // a deep link has no opener in this page
      return
    }
    const o = origin.current
    origin.current = null
    if (!o) return
    if (window.scrollY !== o.y) window.scrollTo(0, o.y)
    const t = o.trigger
    let target: HTMLElement | null = t && t !== document.body && t.isConnected ? t : null
    if (!target) {
      target = document.getElementById(o.id)?.querySelector<HTMLElement>('button.open') ?? document.querySelector('main')
      if (target?.tagName === 'MAIN') target.tabIndex = -1 // focus() does nothing on a plain main
    }
    target?.focus({ preventScroll: true })
  }, [openId])

  const open = useCallback((id: ProjectId, trigger?: HTMLElement) => {
    origin.current ??= { trigger: trigger ?? (document.activeElement as HTMLElement | null), id, y: window.scrollY }
    history.pushState(null, '', PREFIX + id)
    pushed.current = true
    setOpenId(id)
  }, [])

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      history.back() // pops the entry open() pushed, so no duplicate is left behind
    } else if (fromHash()) {
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    setOpenId(null)
  }, [])

  return { openId, open, close }
}
