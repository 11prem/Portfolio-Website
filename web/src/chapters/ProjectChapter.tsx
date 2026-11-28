import { Fragment, type ReactNode } from 'react'
import type { ProjectId } from '../content.types'
import Reveal from '../motion/Reveal'
import type { ChapterId } from '../state/progress'
import VideoScreen from '../video/VideoScreen'
import { Chapter, Kicker, OpenProject, project, titleId } from './Chapter'

type Props = {
  id: ProjectId & ChapterId
  bias: 'left' | 'right'
  onOpen: (id: ProjectId) => void
  /** A bounded slot after the card for a later live demo. */
  slot?: ReactNode
}

/** One project as a title card over its field shape: kicker, title, one line, stack, and the door to the panel. */
export default function ProjectChapter({ id, bias, onOpen, slot }: Props) {
  const { title, kicker, summary, stack, video, nda } = project(id)
  return (
    <Chapter id={id} bias={bias} className="chapter--card">
      <div className="card">
        {video && !nda && (
          <div className="screen-slot">
            <VideoScreen src={video} poster={video.poster} label={video.label} />
          </div>
        )}
        <div className="card__body">
          <Kicker id={id}>{kicker}</Kicker>
          <h2 id={titleId(id)} className="display">
            <Reveal as="span">{title}</Reveal>
          </h2>
          <p className="lede">{summary}</p>
          <p className="meta">
            {stack.map((item, i) => (
              <Fragment key={item}>
                {i > 0 && ' '}
                <span className="meta__item">
                  {item}
                  {i < stack.length - 1 && ' ·'}
                </span>
              </Fragment>
            ))}
          </p>
          <OpenProject id={id} onOpen={onOpen} />
          {slot}
        </div>
      </div>
    </Chapter>
  )
}
