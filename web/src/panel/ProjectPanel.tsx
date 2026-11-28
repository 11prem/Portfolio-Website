import { AnimatePresence, motion, type Transition } from 'motion/react'
import { useRef, useState, type SyntheticEvent } from 'react'
import { content } from '../content'
import type { Project, ProjectId } from '../content.types'
import { usePrefersReducedMotion } from '../field/usePrefersReducedMotion'
import type { ChapterId } from '../state/progress'
import LoopVideo from '../video/LoopVideo'
import { useDialog } from './useDialog'
import './ProjectPanel.css'

/** Which chapter's accent a project's panel wears. */
export const CHAPTER_OF: Record<ProjectId, ChapterId> = {
  agents: 'agents',
  meetassist: 'meetassist',
  resolve: 'earlier',
  uomi: 'uomi',
  migration: 'migration',
  aarcs: 'earlier',
  robotarm: 'earlier',
}

const EASE = [0.16, 1, 0.3, 1] as const
const hide = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.hidden = true // missing still or screenshot: show nothing rather than a broken image
}
const n2 = (i: number) => String(i + 1).padStart(2, '0')

/** Project detail over the film: a right slide-over on desktop, a bottom sheet on phones. Closed when id is null. */
export default function ProjectPanel({ id, onClose }: { id: ProjectId | null; onClose: () => void }) {
  const project = id ? content.projects.find((p) => p.id === id) : undefined
  return <AnimatePresence>{project && <Sheet key={project.id} project={project} onClose={onClose} />}</AnimatePresence>
}

function Sheet({ project, onClose }: { project: Project; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const [wide] = useState(() => window.matchMedia('(min-width: 768px)').matches)

  useDialog(ref, onClose)

  const t: Transition = reduced ? { duration: 0.12 } : { duration: 0.6, ease: EASE }
  const away = reduced ? { opacity: 0 } : wide ? { x: '100%' } : { y: '100%' }
  const here = reduced ? { opacity: 1 } : { x: 0, y: 0 }
  const { id, title, kicker, summary, story, built, stack, nda } = project
  const titleId = `panel-${id}-title`

  return (
    <div className="panel" data-chapter={CHAPTER_OF[id]}>
      <motion.div
        className="panel__scrim"
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={t}
      />
      <motion.div
        ref={ref}
        className="panel__sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-lenis-prevent
        initial={away}
        animate={here}
        exit={away}
        transition={t}
      >
        <div className="panel__bar">
          <p className="panel__kicker">{kicker}</p>
          <button type="button" className="panel__close" onClick={onClose}>
            Close
          </button>
        </div>

        <h2 id={titleId} className="panel__title">
          {title}
        </h2>
        <p className="panel__summary">{summary}</p>

        {nda ? (
          <img className="panel__still" src={`/stills/${id}.webp`} alt="" loading="lazy" onError={hide} />
        ) : (
          <>
            {project.video && (
              <LoopVideo className="panel__media panel__video" controls sources={project.video} poster={project.video.poster} label={project.video.label} />
            )}
            {project.images?.map((img) => (
              <img key={img.src} className="panel__media" src={img.src} alt={img.alt} loading="lazy" onError={hide} />
            ))}
          </>
        )}

        <p className="panel__story">{story}</p>

        <h3 className="panel__label">What I built</h3>
        <ol className="panel__built" role="list">
          {built.map((line, i) => (
            <li key={line}>
              <span className="panel__n" aria-hidden="true">
                {n2(i)}
              </span>
              {line}
            </li>
          ))}
        </ol>

        <h3 className="panel__label">Stack</h3>
        <p className="panel__stack">{stack.join(' · ')}</p>

        {!nda && project.links && (
          <ul className="panel__links" role="list">
            {project.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  )
}
