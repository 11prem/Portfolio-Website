import { content } from '../content'
import Reveal from '../motion/Reveal'
import { Chapter, Kicker, titleId } from './Chapter'

/** The embedding map. The search box itself arrives with Task 7, in the bounded slot. */
export default function Search() {
  const { kicker, title, lede } = content.chapters.search
  return (
    <Chapter id="search" bias="left" className="chapter--card">
      <div className="card">
        <div className="card__body">
          <Kicker id="search">{kicker}</Kicker>
          <h2 id={titleId('search')} className="display">
            <Reveal as="span">{title}</Reveal>
          </h2>
          <p className="lede">{lede}</p>
          <div className="slot" data-slot="search" />
        </div>
      </div>
    </Chapter>
  )
}
