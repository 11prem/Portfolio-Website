import type { DataTexture } from 'three'
import { getWaveVersion } from '../state/wave'
import { writeWave, type WaveLayout } from './shapes/waveform'

/** The live waveform's bookkeeping: its texture, and a copy of that texture's resting data to put back. */
export type WaveState = { tex: DataTexture; base: Float32Array; at: number; version: number }
export type WaveFrame = {
  /** The mic demo's bars, or null when none is running. */
  bars: Float32Array | null
  /** Reduced motion: the field is a still, so nothing moves. */
  still: boolean
  /** MeetAssist is the shown side of the blend (the active chapter). */
  shown: boolean
  /** MeetAssist is on either side of the blend at all. */
  onScreen: boolean
}

const MIN_DT = 1 / 30

/**
 * One frame of MeetAssist's live waveform; returns the state to keep for the next. The texture's own array is
 * rewritten in place (no new shape, no new geometry) and re-uploaded at most 30 times a second, and only when a new
 * level has been pushed since the last write.
 * It reacts only while MeetAssist is the active chapter. While the shape morphs away the last frame holds (a swap
 * back to the resting one would pop mid-blend), and the resting data returns once the shape is off screen, or at
 * once if the demo stops while its chapter is shown.
 */
export function stepWave(
  s: WaveState | null,
  tex: DataTexture | undefined,
  { bars, still, shown, onScreen }: WaveFrame,
  now: number,
  count: number,
  layout: WaveLayout | undefined,
): WaveState | null {
  if (s && s.tex !== tex) s = null // the textures were rebuilt: the old one and its baseline are gone
  if (tex && layout && bars && shown && !still) {
    const data = tex.image.data as Float32Array
    s ??= { tex, base: data.slice(), at: -Infinity, version: -1 }
    const version = getWaveVersion()
    if (now - s.at >= MIN_DT && version !== s.version) {
      writeWave(data, count, bars, layout)
      tex.needsUpdate = true
      s.at = now
      s.version = version
    }
    return s
  }
  if (s && (shown || !onScreen)) {
    ;(s.tex.image.data as Float32Array).set(s.base)
    s.tex.needsUpdate = true
    return null
  }
  return s
}
