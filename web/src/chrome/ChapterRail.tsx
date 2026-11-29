import type { CSSProperties } from 'react'
import { useProgress, type ChapterId } from '../state/progress'
import { useJump } from './useJump'
import './chrome.css'
import './ChapterRail.css'

const CHAPTERS: { id: ChapterId; label: string }[] = [
  { id: 'intro', label: 'Index' },
  { id: 'agents', label: 'Agents' },
  { id: 'meetassist', label: 'MeetAssist' },
  { id: 'search', label: 'Search' },
  { id: 'uomi', label: 'UOMi' },
  { id: 'migration', label: 'Migration' },
  { id: 'earlier', label: 'Earlier' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
]

/** Chapter names down the edge on desktop, a thin progress bar on mobile. `active` defaults to the live scroll state. */
export default function ChapterRail({ active }: { active?: ChapterId }) {
  const jump = useJump()
  const live = useProgress().active
  const current = active ?? live
  const index = CHAPTERS.findIndex((c) => c.id === current)
  const step = index + 1

  return (
    <>
      <nav className="rail" aria-label="Chapters" data-chapter={current}>
        <ol className="rail__list" role="list">
          {CHAPTERS.map(({ id, label }) => (
            <li key={id}>
              <a
                className="rail__link"
                href={`#${id}`}
                onClick={jump(`#${id}`)}
                aria-current={id === current ? 'step' : undefined}
              >
                {label}
                <span className="rail__tick" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div
        className="rail-bar"
        role="progressbar"
        aria-label="Chapter progress"
        aria-valuemin={1}
        aria-valuemax={CHAPTERS.length}
        aria-valuenow={step}
        aria-valuetext={`${CHAPTERS[index].label}, ${step} of ${CHAPTERS.length}`}
        data-chapter={current}
        style={{ '--step': step / CHAPTERS.length } as CSSProperties}
      />
    </>
  )
}
