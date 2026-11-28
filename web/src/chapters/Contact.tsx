import { content } from '../content'
import { Chapter, Kicker } from './Chapter'

/** The film resolves on the horizon: the address, set large, and the three ways to follow up. */
export default function Contact() {
  const { email, links, resume } = content.person
  return (
    <Chapter id="contact" bias="right" className="contact">
      <Kicker id="contact" as="h2">
        {content.chapters.contact.title}
      </Kicker>
      <a className="contact__email" href={`mailto:${email}`}>
        {email}
      </a>
      <ul className="contact__links" role="list">
        <li>
          <a href={links.github} target="_blank" rel="noopener">
            GitHub
          </a>
        </li>
        <li>
          <a href={links.linkedin} target="_blank" rel="noopener">
            LinkedIn
          </a>
        </li>
        <li>
          <a href={resume} target="_blank" rel="noopener">
            Résumé
          </a>
        </li>
      </ul>
    </Chapter>
  )
}
