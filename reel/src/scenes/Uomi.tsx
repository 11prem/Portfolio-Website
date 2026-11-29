import { interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { beat, expoOut } from '../lib/beat'
import { Chapter } from '../lib/Chapter'
import { Field, unit } from '../lib/Field'
import { project } from '../lib/project'
import { fieldShapes, screenH } from '../lib/shapes'
import { useLayout } from '../lib/Type'
import { ACCENT } from '../tokens'

const p = project('uomi')
const IN = beat(2) // footage cuts in when the particle screen has formed

/** Real UOMi footage in a rounded mask exactly over the particle screen. No bezel. */
const Footage: React.FC = () => {
  const f = useCurrentFrame()
  const { portrait, width, height } = useLayout()
  const s = fieldShapes(portrait)
  const u = unit(width, height)
  const h = screenH(portrait) * u
  const w = (h * 780) / 1688
  const cx = width / 2 + s.screen.place.dx * u
  const cy = height / 2 - s.screen.place.dy * u
  const r = 0.42 * u
  const t = interpolate(f, [0, 18], [0, 1], { extrapolateRight: 'clamp', easing: expoOut })
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        clipPath: `inset(${(1 - t) * 100}% 0 0 0 round ${r}px)`,
      }}
    >
      <OffthreadVideo
        src={staticFile('video/uomi.mp4')}
        muted
        playbackRate={1.5}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </div>
  )
}

export const Uomi: React.FC = () => {
  const { portrait } = useLayout()
  const s = fieldShapes(portrait)
  return (
    <>
      <Field from={s.cloud} to={s.screen} accent={ACCENT.uomi} morph={[0, beat(2)]} push={0} />
      <Sequence from={IN} layout="none">
        <Footage />
      </Sequence>
      <Chapter chapter="uomi" index="04" kicker={p.kicker} title={p.title} summary={p.summary} maxWidth={760} />
    </>
  )
}
