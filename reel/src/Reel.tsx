import { useEffect, useState } from 'react'
import { AbsoluteFill, continueRender, delayRender, Sequence, useCurrentFrame } from 'remotion'
import { beat, BLOOMS, SceneLen, SCENES, START, TOTAL_BEATS, type SceneId } from './lib/beat'
import { fieldShapes } from './lib/shapes'
import { mono, useLayout } from './lib/Type'
import { Agents } from './scenes/Agents'
import { Close } from './scenes/Close'
import { MeetAssist } from './scenes/MeetAssist'
import { Migration } from './scenes/Migration'
import { Open } from './scenes/Open'
import { Search } from './scenes/Search'
import { Uomi } from './scenes/Uomi'
import { C } from './tokens'

const VIEW: Record<SceneId, React.FC> = {
  open: Open,
  agents: Agents,
  meetassist: MeetAssist,
  search: Search,
  uomi: Uomi,
  migration: Migration,
  close: Close,
}

const LABEL: Record<SceneId, string> = {
  open: 'Showreel',
  agents: '01 / 05',
  meetassist: '02 / 05',
  search: '03 / 05',
  uomi: '04 / 05',
  migration: '05 / 05',
  close: 'Contact',
}

/** Bloom: a brief luminance lift on the cut (6 frames), never a haze. */
const lift = (f: number) => {
  const d = Math.min(...BLOOMS.map((b) => (f >= beat(b) ? f - beat(b) : Infinity)))
  return d < 6 ? 1 + 0.32 * (1 - d / 6) ** 2 : 1
}

/** Persistent metadata, as on the site: name, chapter index, timecode and a progress rule with chapter ticks. */
const Chrome: React.FC = () => {
  const f = useCurrentFrame()
  const { portrait, m } = useLayout()
  const scene = [...SCENES].reverse().find((s) => f >= beat(START[s.id]))!
  const size = portrait ? 22 : 18
  const secs = f / 30
  const tc = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${(secs % 60).toFixed(1).padStart(4, '0')}`
  return (
    <>
      <div style={{ position: 'absolute', top: m * 0.75, left: m, right: m, display: 'flex', justifyContent: 'space-between' }}>
        <span style={mono(size, C.ink)}>Prem B</span>
        <span style={mono(size)}>{LABEL[scene.id]}</span>
      </div>
      <div style={{ position: 'absolute', bottom: m * 0.75, left: m, right: m }}>
        <div style={{ ...mono(size), marginBottom: 14 }}>{tc}</div>
        <div style={{ position: 'relative', height: 1, background: C.rule }}>
          <div style={{ position: 'absolute', inset: 0, right: 'auto', width: `${(f / beat(TOTAL_BEATS)) * 100}%`, background: C.ink }} />
          {SCENES.slice(1).map((s) => (
            <div
              key={s.id}
              style={{ position: 'absolute', left: `${(START[s.id] / TOTAL_BEATS) * 100}%`, top: -4, width: 1, height: 9, background: C.inkDim }}
            />
          ))}
        </div>
      </div>
    </>
  )
}

export const Reel: React.FC = () => {
  const f = useCurrentFrame()
  const { portrait } = useLayout()
  const [handle] = useState(() => delayRender('fonts'))
  const [ready, setReady] = useState(false)
  useEffect(() => {
    // The wordmark is sampled from Host Grotesk on a canvas: the font must be loaded before any shape is built.
    Promise.all([
      document.fonts.load('800 100px "Host Grotesk Variable"'),
      document.fonts.load('400 40px "Host Grotesk Variable"'),
      document.fonts.load('500 20px "JetBrains Mono Variable"'),
    ]).then(() => {
      fieldShapes(portrait)
      setReady(true)
      continueRender(handle)
    })
  }, [handle, portrait])

  return (
    <AbsoluteFill style={{ background: C.base, filter: `brightness(${lift(f)})` }}>
      {ready &&
        SCENES.map(({ id, beats }) => {
          const View = VIEW[id]
          return (
            <Sequence key={id} from={beat(START[id])} durationInFrames={beat(beats)} name={id}>
              <SceneLen.Provider value={beat(beats)}>
                <View />
              </SceneLen.Provider>
            </Sequence>
          )
        })}
      <Chrome />
    </AbsoluteFill>
  )
}
