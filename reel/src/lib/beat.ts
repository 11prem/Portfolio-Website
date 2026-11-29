import { createContext, useContext } from 'react'
import { Easing } from 'remotion'

export const FPS = 30
export const BPM = 120
export const FRAMES_PER_BEAT = (FPS * 60) / BPM // 15

/** Frame of beat n on the 120 BPM grid. Every cut in the reel is placed with this. */
export const beat = (n: number) => Math.round(n * FRAMES_PER_BEAT)

/** Site entrance easing, expo-out. */
export const expoOut = Easing.bezier(0.16, 1, 0.3, 1)

/** Scene order and length in beats. Total 76 beats = 38 s. */
export const SCENES = [
  { id: 'open', beats: 12 },
  { id: 'agents', beats: 8 },
  { id: 'meetassist', beats: 12 },
  { id: 'search', beats: 8 },
  { id: 'uomi', beats: 16 },
  { id: 'migration', beats: 8 },
  { id: 'close', beats: 12 },
] as const

export type SceneId = (typeof SCENES)[number]['id']

/** Start beat of each scene. */
export const START = SCENES.reduce(
  (acc, s, i) => ({ ...acc, [s.id]: i === 0 ? 0 : acc[SCENES[i - 1].id] + SCENES[i - 1].beats }),
  {} as Record<SceneId, number>,
)

export const TOTAL_BEATS = SCENES.reduce((a, s) => a + s.beats, 0)

/** Bloom (brief luminance lift) beats. At most one per 8 beats: checked in beat.check.ts. */
export const BLOOMS = [START.agents, START.uomi + 2, START.close]

/** Length in frames of the scene being rendered (Reel provides it around each Sequence). */
export const SceneLen = createContext(beat(8))
export const useSceneLen = () => useContext(SceneLen)
