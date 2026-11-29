import { useEffect, useState } from 'react'
import { content } from '../content'
import { useJump } from './useJump'
import './chrome.css'
import './Nav.css'

const NEAR_TOP = 80 // px: within this of the top the links are always there
const STEP = 4 // px of scroll that counts as a direction

/** True while the visitor scrolls down away from the top, so the links do not sit over the text; scrolling up or the top brings them back. */
function useScrolledAway(): boolean {
  const [away, setAway] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const on = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < STEP) return
      setAway(y > NEAR_TOP && y > last)
      last = y
    }
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return away
}

export default function Nav() {
  const jump = useJump()
  const away = useScrolledAway()
  const { name, resume, email } = content.person
  return (
    <header className="nav" data-away={away || undefined}>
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
