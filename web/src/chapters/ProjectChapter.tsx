import { Fragment, lazy, Suspense, type ReactNode } from 'react'
import type { ProjectId, VideoAsset } from '../content.types'
import Reveal from '../motion/Reveal'
import type { ChapterId } from '../state/progress'
import { useScreenBox } from '../video/useScreenBox'
import { Chapter, Kicker, OpenProject, project, titleId } from './Chapter'

// The tilt plane brings the motion library (~45 KB gz) with it, so it is a chunk of its own; its poster stands in at the same size.
const VideoScreen = lazy(() => import('../video/VideoScreen'))

/** The recording, on the field's dotted screen plane: the slot is sized and placed from the same box the plane is built from. */
function ScreenSlot({ video, paused }: { video: VideoAsset; paused?: boolean }) {
  const style = useScreenBox()
  return (
    <div className="screen-slot" style={style}>
      <Suspense fallback={<img className="screen" src={video.poster} alt={video.label} />}>
        <VideoScreen src={video} poster={video.poster} label={video.label} paused={paused} />
      </Suspense>
    </div>
  )
}

type Props = {
  id: ProjectId & ChapterId
  bias: 'left' | 'right'
  onOpen: (id: ProjectId) => void
  /** A project panel is open over the film: the chapter video holds still. */
  paused?: boolean
  /** A bounded slot after the card for a later live demo. */
  slot?: ReactNode
}

/** One project as a title card over its field shape: kicker, title, one line, stack, and the door to the panel. */
export default function ProjectChapter({ id, bias, onOpen, paused, slot }: Props) {
  const { title, kicker, summary, stack, video, nda } = project(id)
  return (
    <Chapter id={id} bias={bias} className="chapter--card">
      <div className={video && !nda ? 'card card--screen' : 'card'}>
        {video && !nda && <ScreenSlot video={video} paused={paused} />}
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
