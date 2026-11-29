import { useSyncExternalStore } from 'react'

export type ChapterId =
  | 'intro' | 'agents' | 'meetassist' | 'search' | 'uomi' | 'migration' | 'earlier' | 'about' | 'contact'
export type ChapterBounds = { id: ChapterId; start: number; end: number }[]
export type Blend = { from: ChapterId; to: ChapterId; mix: number; active: ChapterId }

/** Each chapter holds its own shape for its first 65%, then morphs into the next over the last 35%. */
const MORPH = 0.35

const solo = (id: ChapterId): Blend => ({ from: id, to: id, mix: 0, active: id })
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/**
 * Pure: scroll position -> which chapters the field blends between.
 * Progress is measured with the viewport's top edge (scrollY against start/end). viewportH is only
 * used so the page's final scroll position is reachable: scrollY can never exceed end - viewportH, so a
 * `contact` shorter than the viewport would never be entered. The last chapter's start (and the one
 * before it's end) is pulled up to that limit, which keeps the blend continuous and means the last
 * viewport of the page counts as fully inside `contact`.
 */
export function blendAt(bounds: ChapterBounds, scrollY: number, viewportH: number): Blend {
  const n = bounds.length
  if (n === 0) return solo('intro')
  const last = n - 1
  const cap = Math.max(bounds[last].end - viewportH, bounds[last - 1]?.start ?? -Infinity)
  const start = (i: number) => (i === last ? Math.min(bounds[i].start, cap) : bounds[i].start)
  const end = (i: number) => (i === last - 1 ? Math.min(bounds[i].end, cap) : bounds[i].end)

  for (let i = 0; i < last; i++) {
    if (scrollY >= end(i)) continue
    const t = (scrollY - start(i)) / (end(i) - start(i))
    const mix = clamp01((t - (1 - MORPH)) / MORPH)
    if (mix === 0) return solo(bounds[i].id)
    const [from, to] = [bounds[i].id, bounds[i + 1].id]
    return { from, to, mix, active: mix < 0.5 ? from : to }
  }
  return solo(bounds[last].id)
}

let bounds: ChapterBounds = []
let snap: Blend = solo('intro')
let notified = snap // last snapshot subscribers were told about; getProgress() may move `snap` ahead of it
const subs = new Set<() => void>()
let raf = 0

function refresh(): void {
  if (typeof window === 'undefined') return
  const next = blendAt(bounds, window.scrollY, window.innerHeight)
  if (next.from !== snap.from || next.to !== snap.to || next.mix !== snap.mix || next.active !== snap.active) snap = next
}

// One notification per frame however many scroll events fire; the snapshot itself is never stale.
function onChange(): void {
  refresh()
  if (snap === notified || raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    notified = snap
    subs.forEach((fn) => fn())
  })
}

/** Call whenever chapter layout is (re)measured. */
export function setBounds(b: ChapterBounds): void {
  bounds = b
  onChange()
}

/** Synchronous snapshot for non-React readers (render loops). Referentially stable while unchanged. */
export function getProgress(): Blend {
  refresh()
  return snap
}

export function subscribe(fn: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  if (subs.size === 0) {
    window.addEventListener('scroll', onChange, { passive: true })
    window.addEventListener('resize', onChange)
  }
  subs.add(fn)
  return () => {
    subs.delete(fn)
    if (subs.size > 0) return
    window.removeEventListener('scroll', onChange)
    window.removeEventListener('resize', onChange)
    cancelAnimationFrame(raf)
    raf = 0
  }
}

const serverSnapshot = solo('intro')
export const useProgress = (): Blend => useSyncExternalStore(subscribe, getProgress, () => serverSnapshot)
