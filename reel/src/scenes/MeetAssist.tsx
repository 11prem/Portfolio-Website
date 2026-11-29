import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { beat, expoOut, useSceneLen } from '../lib/beat'
import { Chapter } from '../lib/Chapter'
import { Field } from '../lib/Field'
import { project } from '../lib/project'
import { fieldShapes } from '../lib/shapes'
import { mono, useLayout } from '../lib/Type'
import { ACCENT } from '../tokens'

const p = project('meetassist')
const SHOTS = [
  { src: 'img/meetassist-transcript.webp', label: 'Screenshot · transcript view' },
  { src: 'img/meetassist-summary.webp', label: 'Screenshot · summary view' },
]
const SWAP = beat(7) // hard cut between the two real screenshots, on the beat

/** Real README screenshot: mask reveal and a slow scale only (no warping). */
const Shot: React.FC = () => {
  const f = useCurrentFrame()
  const len = useSceneLen()
  const { portrait, width, m } = useLayout()
  const w = portrait ? width - 2 * m : 830
  const h = Math.round((w * 873) / 1600)
  const box = portrait ? { left: m, top: 640 } : { right: m, top: 540 - h / 2 - 20 }
  const reveal = interpolate(f, [beat(2), beat(2) + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: expoOut,
  })
  const shot = SHOTS[f < SWAP ? 0 : 1]
  const scale = interpolate(f, [beat(2), len], [1.06, 1], { extrapolateLeft: 'clamp' })
  return (
    <div style={{ position: 'absolute', ...box, width: w }}>
      <div style={{ height: h, overflow: 'hidden', borderRadius: 10, clipPath: `inset(0 0 ${(1 - reveal) * 100}% 0)` }}>
        <Img
          src={staticFile(shot.src)}
          style={{ width: '100%', height: '100%', transform: `scale(${scale})`, transformOrigin: '30% 30%' }}
        />
      </div>
      <div style={{ ...mono(portrait ? 22 : 18), marginTop: 18, opacity: reveal }}>{shot.label}</div>
    </div>
  )
}

export const MeetAssist: React.FC = () => {
  const { portrait } = useLayout()
  const len = useSceneLen()
  const s = fieldShapes(portrait)
  const half = 7.6 * s.wave.place.k
  // VAD read-out: a narrow playhead band crosses the waveform once per scene; points inside it light in accent.
  const band = (f: number): [number, number] => {
    const x = -half + (f / len) * 2 * half
    return [x - 0.18, x + 0.18]
  }
  return (
    <>
      <Field from={s.graph} to={s.wave} accent={ACCENT.meetassist} morph={[0, beat(2)]} band={band} push={0} />
      <Shot />
      <Chapter
        chapter="meetassist"
        index="02"
        kicker={p.kicker}
        title={p.title}
        summary={portrait ? undefined : p.summary}
        anchor="top"
        maxWidth={720}
      />
    </>
  )
}
