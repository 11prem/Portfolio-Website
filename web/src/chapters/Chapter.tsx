import type { ElementType, ReactNode } from 'react'
import { content } from '../content'
import type { Project, ProjectId } from '../content.types'
import type { ChapterId } from '../state/progress'
import './chapters.css'

export const ORDER: ChapterId[] = ['intro', 'agents', 'meetassist', 'search', 'uomi', 'migration', 'earlier', 'about', 'contact']

export const project = (id: ProjectId): Project => content.projects.find((p) => p.id === id)!

export const titleId = (id: ChapterId) => `${id}-title`

type ChapterProps = { id: ChapterId; bias: 'left' | 'right'; className?: string; children: ReactNode }

/** A chapter of the film: labelled by its heading, and a focus target (without a ring) for chapter jumps. */
export function Chapter({ id, bias, className, children }: ChapterProps) {
  return (
    <section
      id={id}
      data-chapter={id}
      aria-labelledby={titleId(id)}
      tabIndex={-1}
      className={`chapter chapter--${bias}${className ? ` ${className}` : ''}`}
    >
      {children}
    </section>
  )
}

/** Chapter index, a short rule and an optional label: the chapter's one accent touch. */
export function Kicker({ id, as: Tag = 'p', children }: { id: ChapterId; as?: ElementType; children?: ReactNode }) {
  return (
    <Tag className="kicker" id={Tag === 'p' ? undefined : titleId(id)}>
      <span className="kicker__n">{String(ORDER.indexOf(id)).padStart(2, '0')}</span>{' '}
      <span className="kicker__rule" aria-hidden="true" />
      {children}
    </Tag>
  )
}

export function OpenProject({ id, onOpen }: { id: ProjectId; onOpen: (id: ProjectId, trigger?: HTMLElement) => void }) {
  return (
    <button
      type="button"
      className="open"
      onClick={(e) => onOpen(id, e.currentTarget)}
      aria-label={`Open project: ${project(id).title}`}
    >
      Open project
      <span className="open__rule" aria-hidden="true" />
    </button>
  )
}
