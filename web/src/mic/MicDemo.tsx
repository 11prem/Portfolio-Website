import { useEffect, useRef, useState } from 'react'
import { content } from '../content'
import { clearWave, pushLevel } from '../state/wave'
import { useMic } from './useMic'
import { createVad, dbToLevel, demoDb, rmsDb } from './vad'

const FRAME_MS = 33 // at most 30 reads a second, which is also how often the field's waveform can change

/**
 * Opt-in voice-activity demo for the MeetAssist chapter. Nothing runs until the button is pressed. The microphone
 * level is read, run through a simple energy VAD and drawn as the field's waveform; when there is no microphone
 * (blocked, missing, unsupported) a looped demo signal drives the same pipeline. It stops with the chapter's
 * visibility, with the button, and with the component.
 */
export default function MicDemo() {
  const copy = content.mic
  const { state, start, stop, analyser } = useMic()
  const root = useRef<HTMLDivElement>(null)
  const [speaking, setSpeaking] = useState(false)
  const [segments, setSegments] = useState(0)
  const running = state !== 'idle'
  const demo = state === 'denied' || state === 'unsupported'

  useEffect(() => {
    if (!demo && !(state === 'live' && analyser)) return
    const vad = createVad()
    const samples = analyser && new Float32Array(analyser.fftSize)
    let t0: number | null = null
    let last = -Infinity
    let raf = 0
    setSpeaking(false)
    setSegments(0)
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < FRAME_MS) return
      last = now
      t0 ??= now
      if (analyser && samples) analyser.getFloatTimeDomainData(samples)
      const db = samples ? rmsDb(samples) : demoDb(now - t0)
      setSpeaking(vad.push(db, now - t0) === 'speech')
      setSegments(vad.segments().length)
      pushLevel(dbToLevel(db))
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
  const detail = `${copy.sep}${speaking ? copy.speech : copy.silence}${copy.sep}${segments} ${segments === 1 ? copy.segment : copy.segments}`

  return (
    <div className="mic" ref={root}>
      <button type="button" className="open" onClick={() => (running ? stop() : void start())}>
        {running ? copy.stop : copy.cta}
        <span className="open__rule" aria-hidden="true" />
      </button>
      {/* Only the coarse state is announced: speech/silence flips every second or so, which a screen reader would chatter through. */}
      <p className="meta mic__state">
        <span role="status" aria-live="polite">
          {status}
        </span>
        {(state === 'live' || demo) && <span>{detail}</span>}
      </p>
      <p className="mic__caption">{copy.caption}</p>
    </div>
  )
}
