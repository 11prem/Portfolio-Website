// The mic demo writes, the field reads (in the lazy chunk, once per frame): no props through App between the two.
// One array rewritten in place; nothing subscribes, because the render loop polls getWave().

/** One bar per column of the field's waveform shape (chapterShapes' speech() has 120). */
export const WAVE_BARS = 120

const bars = new Float32Array(WAVE_BARS)
let live = false
let version = 0

/** Appends the newest level (0..1) on the right and drops the oldest on the left: a scrolling read-out. */
export function pushLevel(level: number): void {
  bars.copyWithin(0, 1)
  bars[WAVE_BARS - 1] = level
  live = true
  version++
}

/** The demo has ended: the field goes back to its resting waveform. */
export function clearWave(): void {
  bars.fill(0)
  live = false
}

/** The bars (0..1, oldest first) while a demo is feeding them, else null. Always the same array: read it, don't keep it. */
export const getWave = (): Float32Array | null => (live ? bars : null)

/** Bumped by every pushLevel: the field re-uploads its texture only when this has moved since its last write. */
export const getWaveVersion = (): number => version
