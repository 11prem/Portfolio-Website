import { content } from '../content'
import { Chapter, Kicker } from './Chapter'

// Widths the build writes (see scripts/process-images.mjs): the top tier is the photo's own 1512 px, never enlarged.
const PHOTO_WIDTHS = [640, 1080, 1512]
const photoSet = (ext: string) => PHOTO_WIDTHS.map((w) => `/img/terracotta-${w}.${ext} ${w}w`).join(', ')
const PHOTO_SIZES = 'min(20rem, 90vw)' // the .about__photo max-width

/** Bio, a portrait over the facts, and the full skills list as plain text for keyword scans. */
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
      <div className="about__side">
        <picture>
          <source type="image/avif" srcSet={photoSet('avif')} sizes={PHOTO_SIZES} />
          <source type="image/webp" srcSet={photoSet('webp')} sizes={PHOTO_SIZES} />
          <img
            className="about__photo"
            src="/img/terracotta-1080.jpg"
            srcSet={photoSet('jpg')}
            sizes={PHOTO_SIZES}
            width={1080}
            height={1440}
            loading="lazy"
            decoding="async"
            alt={`Portrait of ${person.name} leaning against a terracotta wall in a white T-shirt, looking down`}
          />
        </picture>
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
      </div>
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
