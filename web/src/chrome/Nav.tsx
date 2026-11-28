import { content } from '../content'
import { useJump } from './useJump'
import './chrome.css'
import './Nav.css'

export default function Nav() {
  const jump = useJump()
  const { name, resume, email } = content.person
  return (
    <header className="nav">
      <a className="nav__mark" href="#intro" onClick={jump(0)}>
        {name}
      </a>
      <nav aria-label="Primary">
        <ul className="nav__links" role="list">
          <li className="nav__work">
            <a href="#agents" onClick={jump('#agents')}>
              Work
            </a>
          </li>
          <li>
            <a href="#about" onClick={jump('#about')}>
              About
            </a>
          </li>
          <li>
            <a href={resume} target="_blank" rel="noopener">
              Résumé
            </a>
          </li>
          <li>
            <a href={`mailto:${email}`}>Email</a>
          </li>
        </ul>
      </nav>
    </header>
  )
}
