import { useCallback, useEffect, useRef, useState } from 'react'

export type MicState = 'idle' | 'asking' | 'live' | 'denied' | 'unsupported'
type Held = { stream: MediaStream; ctx?: AudioContext }

/**
 * The microphone, opt-in and analysis-only: audio is requested only from start(), only measured (an AnalyserNode that
 * is never connected to the speakers), and never recorded, stored or sent. stop() ends every track and closes the
 * audio context, and so does unmounting. A refusal or a missing microphone is a state, not an exception.
 */
export function useMic() {
  const [state, setState] = useState<MicState>('idle')
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const held = useRef<Held | null>(null)
  const attempt = useRef(0) // a start() that is answered after stop() or unmount must not take the microphone

  const release = useCallback(() => {
    const h = held.current
    held.current = null
    h?.stream.getTracks().forEach((t) => t.stop())
    void h?.ctx?.close().catch(() => {})
  }, [])

  const stop = useCallback(() => {
    attempt.current++
    release()
    setAnalyser(null)
    setState('idle')
  }, [release])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setState('unsupported')
    const mine = ++attempt.current
    setState('asking')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (mine !== attempt.current) return stream.getTracks().forEach((t) => t.stop()) // stopped while the prompt was open
      held.current = { stream } // held before anything else can throw, so release() always finds it
      // The browser or OS ended the capture (device unplugged, permission revoked, indicator closed): reset like stop().
      stream.getTracks().forEach((t) => t.addEventListener('ended', () => mine === attempt.current && stop()))
      const ctx = (held.current.ctx = new AudioContext())
      const node = ctx.createAnalyser()
      node.fftSize = 2048 // 43 ms at 48 kHz: covers the gap between two 30 Hz reads
      ctx.createMediaStreamSource(stream).connect(node)
      void ctx.resume().catch(() => {}) // created after an await: some browsers start it suspended; never awaited, as Safari can leave it pending
      setAnalyser(node)
      setState('live')
    } catch (e) {
      if (mine !== attempt.current) return
      release()
      setState((e as DOMException)?.name === 'NotAllowedError' ? 'denied' : 'unsupported') // no usable mic is the same to the demo
    }
  }, [release, stop])

  useEffect(
    () => () => {
      attempt.current++
      release()
    },
    [release],
  )

  // A hidden tab should not keep listening: release the microphone as soon as the visitor leaves the page.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && held.current) stop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [stop])

  return { state, start, stop, analyser }
}
