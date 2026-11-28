import { content } from '../content'
import { Chapter, Kicker } from './Chapter'

/** Bio, facts and the full skills list as plain text for keyword scans. The facts column can take a photo later. */
export default function About() {
  const { person, education, languages, skills, roles, chapters } = content
  const [lead, ...rest] = person.bio
  return (
    <Chapter id="about" bias="left" className="about">
      <Kicker id="about" as="h2">
        {chapters.about.title}
      </Kicker>
      <div className="about__bio">
        <p className="about__lead">{lead}</p>
        {rest.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <dl className="about__facts">
        <div>
          <dt className="meta">Now</dt>
          <dd>
            {roles[0].title}, {roles[0].org} · {person.location}
          </dd>
        </div>
        {education.map((e) => (
          <div key={e.degree}>
            <dt className="meta">Education</dt>
            <dd>
              {e.degree}, {e.school} · {e.start}–{e.end} · {e.score}
            </dd>
          </div>
        ))}
        <div>
          <dt className="meta">Languages</dt>
          <dd>{languages.join(', ')}</dd>
        </div>
      </dl>
      <dl className="skills">
        {Object.entries(skills).map(([group, items]) => (
          <div key={group}>
            <dt className="meta">{group}</dt>
            <dd>{items.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </Chapter>
  )
}
