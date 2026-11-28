import { content } from '../content'
import Reveal from '../motion/Reveal'
import { PlayReel } from '../video/Reel'
import { Chapter, titleId } from './Chapter'

export const monthYear = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Title card. The giant wordmark is the field; the DOM carries the name, the line and the current role. */
export default function Intro() {
  const { name, title, positioning, location } = content.person
  const now = content.roles[0]
  return (
    <Chapter id="intro" bias="left" className="intro">
      <div className="intro__foot">
        <h1 id={titleId('intro')} className="intro__title">
          {name}
          <span className="intro__dash"> — </span>
          <span className="intro__role">{title}</span>
        </h1>
        <Reveal as="p" className="intro__line">
          {positioning}
        </Reveal>
        <PlayReel />
      </div>
      <p className="meta intro__meta">
        <span>
          {now.title}, {now.org}
        </span>
        <span>{location}</span>
        <span>Since {monthYear(now.start)}</span>
      </p>
    </Chapter>
  )
}
