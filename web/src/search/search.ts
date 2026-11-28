import { content } from '../content'
import type { ProjectId } from '../content.types'
import { keywordSearch, type Hit } from './keyword'

export type { Hit }
export type Mode = 'model' | 'keyword'
export type Corpus = {
  model: string
  dim: number
  items: { id: string; target: ProjectId | 'about' | 'earlier'; text: string; vec: number[]; pos: [number, number, number] }[]
}
export type Search = {
  /** 'model' once the embedding model has loaded; 'keyword' if it failed, took longer than TIMEOUT_MS, or there is no corpus yet. */
  ready: Promise<Mode>
  search(q: string, k?: number): Promise<{ mode: Mode; hits: Hit[] }>
  /** Terminates the worker and fails any embed in flight; later searches answer from keywords. */
  dispose(): void
}

const TIMEOUT_MS = 15_000
const EMBED_TIMEOUT_MS = 10_000

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

export function topK(q: ArrayLike<number>, items: { id: string; vec: ArrayLike<number> }[], k: number): Hit[] {
  return items
    .map((it) => ({ id: it.id, score: cosine(q, it.vec) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
}

// Its own chunk, but FieldStage imports it statically, so it arrives with the lazy field chunk, not with the first
// search. It is ~200 KB of vectors the first paint never needs. `npm run corpus` fills it. While `items` is empty
// there are no vectors to rank against, so the model is never loaded.
let corpus: Promise<Corpus> | undefined
export const loadCorpus = () =>
  (corpus ??= import('./corpus.json').then(
    (m) => m.default as unknown as Corpus,
    (e) => {
      corpus = undefined
      throw e
    },
  ))
const noCorpus = (): Promise<Corpus> => loadCorpus().catch(() => ({ model: '', dim: 0, items: [] }))

/**
 * Starts loading the embedding model in a worker right away, so call it on the visitor's first focus of the search
 * box, not at page load. The model never touches the main thread; any failure ends in keyword search.
 */
export function createSearch(): Search {
  const pending = new Map<number, { ok(v: number[]): void; fail(): void }>()
  let nextId = 0
  let worker: Worker | undefined
  let dead = false // gave up on the worker: it errored, never loaded, timed out, or was disposed

  const dispose = () => {
    dead = true
    worker?.terminate()
    pending.forEach((p) => p.fail())
    pending.clear()
  }

  const spawn = () =>
    new Promise<Mode>((resolve) => {
      let timer: ReturnType<typeof setTimeout>
      const giveUp = () => {
        clearTimeout(timer)
        dispose()
        resolve('keyword') // a no-op if the model had loaded: later searches see `dead`
      }
      timer = setTimeout(giveUp, TIMEOUT_MS)
      try {
        worker = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' })
      } catch {
        return giveUp()
      }
      worker.addEventListener('error', giveUp)
      worker.addEventListener('message', ({ data }: MessageEvent) => {
        if (data.type === 'ready') {
          clearTimeout(timer)
          return resolve('model')
        }
        if (data.id === undefined) return giveUp() // an error with no query attached: the model never loaded
        const p = pending.get(data.id)
        pending.delete(data.id)
        if (data.type === 'vec') p?.ok(data.vec)
        else p?.fail()
      })
    })

  const embed = (text: string) =>
    new Promise<number[]>((ok, fail) => {
      const id = nextId++
      const timer = setTimeout(() => {
        pending.delete(id)
        fail() // this query only: the worker may still answer later, and that answer is dropped
      }, EMBED_TIMEOUT_MS)
      pending.set(id, {
        ok: (v) => {
          clearTimeout(timer)
          ok(v)
        },
        fail: () => {
          clearTimeout(timer)
          fail()
        },
      })
      worker!.postMessage({ type: 'embed', id, text })
    })

  // After dispose() the worker must not be spawned: the corpus may load after the box has unmounted.
  const ready = noCorpus().then(({ items }) => (items.length && !dead ? spawn() : 'keyword'))

  return {
    ready,
    async search(q, k = 5) {
      const [mode, { items }] = await Promise.all([ready, noCorpus()])
      if (mode === 'model' && !dead && q.trim()) {
        try {
          return { mode, hits: topK(await embed(q), items, k) }
        } catch {
          // this query only: answer it from the keywords and leave the model for the next one
        }
      }
      return { mode: 'keyword', hits: keywordSearch(q, content.passages, k) }
    },
    dispose,
  }
}
