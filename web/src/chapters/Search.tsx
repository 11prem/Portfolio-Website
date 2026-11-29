import { useEffect, useId, useRef, useState } from 'react'
import { content } from '../content'
import type { Passage, ProjectId } from '../content.types'
import Reveal from '../motion/Reveal'
import { createSearch, type Hit, type Mode, type Search as Engine } from '../search/search'
import { useSmoothScroll } from '../scroll/useSmoothScroll'
import { setHits } from '../state/hits'
import { Chapter, Kicker, project, titleId } from './Chapter'

const DEBOUNCE_MS = 200
const PASSAGE = new Map(content.passages.map((p) => [p.id, p]))
const MODE_LABEL = { loading: 'loading model…', model: 'model', keyword: 'keyword' }

const targetTitle = (t: Passage['target']) =>
  t === 'about' || t === 'earlier' ? content.chapters[t].title : project(t).title

type Props = { onOpen: (id: ProjectId, trigger?: HTMLElement) => void }

/**
 * The embedding map and its search box. The model starts loading when the box is first focused (never at page
 * load); the closest passages are listed and lit in the field, and each opens its project or section.
 */
export default function Search({ onOpen }: Props) {
  const { kicker, title, lede } = content.chapters.search
  const inputId = useId()
  const engine = useRef<Engine>(undefined)
  const { scrollTo } = useSmoothScroll()
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'idle' | 'loading' | Mode>('idle')
  const [results, setResults] = useState<Hit[] | null>(null)

  const start = () => {
    if (!engine.current) {
      const e = (engine.current = createSearch())
      setMode('loading')
      void e.ready.then(setMode)
    }
    return engine.current
  }

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults(null)
      setHits([])
      return
    }
    let live = true
    const timer = setTimeout(() => {
      void start()
        .search(q)
        .then((r) => {
          if (!live) return
          const hits = r.hits.filter((h) => PASSAGE.has(h.id)) // a corpus older than the passages must not crash the list
          setMode(r.mode)
          setResults(hits)
          setHits(hits)
        })
        .catch(() => live && setMode('keyword')) // search() should not reject; if it does, label it keyword and stay up
    }, DEBOUNCE_MS)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [query])

  useEffect(
    () => () => {
      setHits([])
      engine.current?.dispose()
    },
    [],
  )

  const go = (target: Passage['target'], trigger: HTMLElement) =>
    target === 'about' || target === 'earlier' ? scrollTo(`#${target}`) : onOpen(target, trigger)

  return (
    <Chapter id="search" bias="left" className="chapter--card chapter--search">
      <div className="card">
        <div className="card__body">
          <Kicker id="search">{kicker}</Kicker>
          <h2 id={titleId('search')} className="display">
            <Reveal as="span">{title}</Reveal>
          </h2>
          <p className="lede">{lede}</p>
          <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
            <label className="meta" htmlFor={inputId}>
              Search the passages
            </label>
            <input
              id={inputId}
              className="search__input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={start}
              placeholder="e.g. offline speech recognition"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            <p className="meta search__mode" role="status">{mode === 'idle' ? '' : MODE_LABEL[mode]}</p>
            <div className="search__results" aria-live="polite">
              {results?.length === 0 && <p className="meta">No passage matches that.</p>}
              {!!results?.length && (
                <ol className="hits" role="list">
                  {results.map((h) => {
                    const p = PASSAGE.get(h.id)!
                    return (
                      <li key={h.id}>
                        <button type="button" className="hit" onClick={(e) => go(p.target, e.currentTarget)}>
                          <span className="hit__text">{p.text}</span>
                          <span className="meta hit__meta">
                            <span className="hit__target">{targetTitle(p.target)}</span>
                            <span>
                              <span className="sr-only">score </span>
                              {h.score.toFixed(2)}
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          </form>
        </div>
      </div>
    </Chapter>
  )
}
