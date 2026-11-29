import { content } from '../content'
import type { ProjectId } from '../content.types'
import Reveal from '../motion/Reveal'
import { Chapter, Kicker, OpenProject, project, titleId } from './Chapter'
import { monthYear } from './Intro'

const PROJECTS: ProjectId[] = ['resolve', 'aarcs', 'robotarm']

/** An index of earlier projects (each opens its panel) and the internships not already covered by one. */
export default function Earlier({ onOpen }: { onOpen: (id: ProjectId) => void }) {
  const projects = PROJECTS.map(project)
  const roles = content.roles.filter((r) => r.end !== 'present' && !projects.some((p) => p.kicker.startsWith(r.org)))
  const { publication } = content
  return (
    <Chapter id="earlier" bias="right" className="earlier">
      <div className="earlier__head">
        <Kicker id="earlier" />
        <h2 id={titleId('earlier')} className="display">
          <Reveal as="span">{content.chapters.earlier.title}</Reveal>
        </h2>
      </div>
      <ol className="rows" role="list">
        {projects.map((p) => (
          <li key={p.id} className="row">
            <p className="meta row__when">{p.kicker}</p>
            <h3 className="row__title">{p.title}</h3>
            <div className="row__text">
              <p>{p.summary}</p>
              {p.id === 'aarcs' && (
                <p className="row__note">
                  <span className="meta">
                    {publication.venue} · {monthYear(publication.date)}
                  </span>{' '}
                  {publication.title}
                </p>
              )}
              <OpenProject id={p.id} onOpen={onOpen} />
            </div>
          </li>
        ))}
        {roles.map((r) => (
          <li key={r.org} className="row">
            <p className="meta row__when">
              {monthYear(r.start)} – {r.end === 'present' ? 'now' : monthYear(r.end)}
            </p>
            <h3 className="row__title">{r.org}</h3>
            <div className="row__text">
              <p className="meta row__role">{r.title}</p>
              <p>{r.summary}</p>
            </div>
          </li>
        ))}
      </ol>
    </Chapter>
  )
}
