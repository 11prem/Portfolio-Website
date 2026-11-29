import { useEffect, useRef, useState } from 'react'
import { content } from '../content'
import { clearWave, pushLevel } from '../state/wave'
import { useMic } from './useMic'
import { createVad, dbToLevel, demoDb, formatSegment, rmsDb, type Segment } from './vad'

const FRAME_MS = 33 // at most 30 reads a second, which is also how often the field's waveform can change
const METER_BARS = 28 // the level meter's history, newest on the right
const LISTED = 3 // segments listed (the newest); the status line counts them all

/**
 * Opt-in voice-activity demo for the MeetAssist chapter. Nothing runs until the button is pressed. The microphone
 * level is read and run through a simple energy VAD. The answer is in the DOM, next to the button: a level meter, the
 * state word and the speech segments found so far. The field's waveform is the bonus; when there is no microphone
 * (blocked, missing, unsupported) a looped demo signal drives the same pipeline. It stops with the chapter's
 * visibility, with the button, and with the component.
 */
export default function MicDemo() {
  const copy = content.mic
  const { state, start, stop, analyser } = useMic()
  const root = useRef<HTMLDivElement>(null)
  const meter = useRef<HTMLDivElement>(null)
  const [speaking, setSpeaking] = useState(false)
  const [segments, setSegments] = useState<Segment[]>([])
  const running = state !== 'idle'
  const demo = state === 'denied' || state === 'unsupported'

  useEffect(() => {
    if (!demo && !(state === 'live' && analyser)) return
    const vad = createVad()
    const samples = analyser && new Float32Array(analyser.fftSize)
    let t0: number | null = null
    let last = -Infinity
    let raf = 0
    const levels = new Float32Array(METER_BARS)
    let listed = ''
    setSpeaking(false)
    setSegments([])
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < FRAME_MS) return
      last = now
      t0 ??= now
      if (analyser && samples) analyser.getFloatTimeDomainData(samples)
      const db = samples ? rmsDb(samples) : demoDb(now - t0)
      setSpeaking(vad.push(db, now - t0) === 'speech')
      // The list re-renders only when a line would read differently (tenths of a second), not on every frame.
      const found = vad.segments()
      const key = found.map((s) => `${Math.floor(s.start / 100)}.${Math.floor(s.end / 100)}`).join()
      if (key !== listed) {
        listed = key
        setSegments(found)
      }
      const level = dbToLevel(db)
      levels.copyWithin(0, 1)
      levels[METER_BARS - 1] = level
      const bars = meter.current?.children
      if (bars) for (let i = 0; i < METER_BARS; i++) (bars[i] as HTMLElement).style.transform = `scaleY(${Math.max(0.06, levels[i])})`
      pushLevel(level)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      clearWave()
    }
  }, [state, demo, analyser])

  // The chapter leaving the screen ends the demo: no microphone stays open (or signal runs) behind the page.
  useEffect(() => {
    const el = root.current?.closest('[data-chapter]') ?? root.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) stop() // the newest entry is the element's current state
    })
    io.observe(el)
    return () => io.disconnect()
  }, [stop])

  const status = { idle: '', asking: copy.asking, live: copy.listening, denied: copy.blocked, unsupported: copy.unavailable }[state]
  const count = `${copy.sep}${segments.length} ${segments.length === 1 ? copy.segment : copy.segments}`
  const on = state === 'live' || demo

  return (
    <div className="mic" ref={root} data-speech={(on && speaking) || undefined}>
      <button type="button" className="open" onClick={() => (running ? stop() : void start())}>
        {running ? copy.stop : copy.cta}
        <span className="open__rule" aria-hidden="true" />
      </button>
      {/* Only the coarse state is announced: speech/silence flips every second or so, which a screen reader would chatter through. */}
      <p className="meta mic__state">
        <span role="status" aria-live="polite">
          {status}
        </span>
        {on && <span>{count}</span>}
      </p>
      {on && (
        <>
          <div className="mic__read" aria-hidden="true">
            <p className="mic__word">{speaking ? copy.speech : copy.silence}</p>
            <div className="mic__meter" ref={meter}>
              {Array.from({ length: METER_BARS }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          </div>
          <ol className="meta mic__segments" role="list" aria-label={copy.segments}>
            {segments.slice(-LISTED).map((s) => (
              <li key={s.start}>{formatSegment(s, copy.sep, copy.seconds)}</li>
            ))}
          </ol>
        </>
      )}
      <p className="mic__caption">{copy.caption}</p>
    </div>
  )
}
