import { useSyncExternalStore } from 'react'
import { WIDE } from './layout'

const QUERIES = ['(orientation: portrait)', WIDE]

const subscribe = (notify: () => void) => {
  const lists = QUERIES.map((q) => matchMedia(q))
  lists.forEach((l) => l.addEventListener('change', notify))
  return () => lists.forEach((l) => l.removeEventListener('change', notify))
}
const snapshot = () => QUERIES.map((q) => (matchMedia(q).matches ? 1 : 0)).join('')

/** Changes when the page must be laid out again: the screen turns between portrait and landscape, or crosses the wide-card breakpoint. */
export const useLayoutKey = (): string => useSyncExternalStore(subscribe, snapshot, () => '')
