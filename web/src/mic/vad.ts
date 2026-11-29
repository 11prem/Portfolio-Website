export type Segment = { start: number; end: number }
export type VadOptions = { threshold?: number; hangoverMs?: number; minSpeechMs?: number }

/**
 * Energy voice-activity detector over frames of RMS level (dBFS). Speech is confirmed after `minSpeechMs` of
 * continuous level above `threshold`; it then runs through quiet gaps up to `hangoverMs` and ends that long
 * after the last loud frame. A segment is counted as soon as it is confirmed, so its `end` is provisional
 * (last loud frame + hangover) until the hangover runs out.
 * shortcut: energy only, so steady loud noise counts as speech; MeetAssist itself uses a neural VAD (Silero).
 */
export function createVad({ threshold = -45, hangoverMs = 300, minSpeechMs = 120 }: VadOptions = {}) {
  const done: Segment[] = []
  let from = -1 // start of the current run of loud frames (-1: none)
  let last = 0 // last loud frame
  let speaking = false

  return {
    push(rmsDb: number, tMs: number): 'speech' | 'silence' {
      if (rmsDb >= threshold) {
        if (!speaking && from < 0) from = tMs
        last = tMs
        if (!speaking && last - from >= minSpeechMs) speaking = true
      } else if (speaking) {
        if (tMs - last > hangoverMs) {
          done.push({ start: from, end: last + hangoverMs })
          speaking = false
          from = -1
        }
      } else from = -1 // a blip that never reached minSpeechMs
      return speaking ? 'speech' : 'silence'
    },
    segments(): Segment[] {
      return [...done, ...(speaking ? [{ start: from, end: last + hangoverMs }] : [])].map((s) => ({ ...s }))
    },
  }
}

/** "0:02.1 · 1.4 s": where a segment starts (m:ss.t from the demo's start) and how long it runs. `sep` goes between them, `unit` after the length. */
export function formatSegment({ start, end }: Segment, sep: string, unit: string): string {
  const tenths = Math.floor(start / 100)
  const s = ((tenths % 600) / 10).toFixed(1).padStart(4, '0')
  return `${Math.floor(tenths / 600)}:${s}${sep}${((end - start) / 1000).toFixed(1)} ${unit}`
}

/** RMS level of a block of samples in dBFS, floored at -100 so digital silence stays a finite number. */
export function rmsDb(samples: Float32Array): number {
  let sum = 0
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]
  return Math.max(-100, 10 * Math.log10(sum / Math.max(1, samples.length) || 1e-10))
}

/** Level in dBFS -> 0..1 for the field's bars: -60 dB and below is flat, -10 dB and above is full height. */
export const dbToLevel = (db: number): number => Math.min(1, Math.max(0, (db + 60) / 50))

const LOOP_MS = 6000
// Three utterances per loop (start, end in ms): long, short, long, with silence between.
const UTTERANCES = [
  [300, 1500],
  [2100, 2700],
  [3200, 5200],
]

/** The stand-in for a microphone: a looped, speech-like level in dBFS. Deterministic in `tMs`. */
export function demoDb(tMs: number): number {
  const t = tMs % LOOP_MS
  return UTTERANCES.some(([a, b]) => t >= a && t < b) ? -26 + 9 * Math.sin(t * 0.03) * Math.sin(t * 0.0071) : -62
}
