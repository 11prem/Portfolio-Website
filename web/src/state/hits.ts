import { useSyncExternalStore } from 'react'
import type { Hit } from '../search/keyword'

// The search box writes, the field reads (in the lazy chunk): no props through App between the two.
const EMPTY: readonly Hit[] = []
let snap: readonly Hit[] = EMPTY
const subs = new Set<() => void>()

/** Replaces the highlighted passages (best first). An empty list clears the field. */
export function setHits(hits: readonly Hit[]): void {
  if (hits.length === 0 && snap === EMPTY) return
  snap = hits.length ? hits : EMPTY
  subs.forEach((fn) => fn())
}

export const getHits = (): readonly Hit[] => snap

function subscribe(fn: () => void): () => void {
  subs.add(fn)
  return () => void subs.delete(fn)
}

export const useHits = (): readonly Hit[] => useSyncExternalStore(subscribe, getHits, () => EMPTY)
