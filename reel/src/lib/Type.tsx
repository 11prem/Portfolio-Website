import type { CSSProperties, ReactNode } from 'react'
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { ACCENT, C, F, type ChapterId } from '../tokens'
import { expoOut } from './beat'

const REVEAL = 18 // 0.6 s line-mask reveal, as on the site

/**
 * One line revealed by mask: the text rises out of its own box with expo-out. The mask extends 0.25em below the
 * line box (and gives it back with a negative margin) so descenders are never clipped; set fontSize on `style`
 * when the child sets its own, so the em matches.
 */
export const MaskLine: React.FC<{ at: number; children: ReactNode; style?: CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame()
  const t = interpolate(f, [at, at + REVEAL], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: expoOut })
  return (
    <div style={style}>
      <div style={{ overflow: 'hidden', paddingBottom: '0.25em', marginBottom: '-0.25em' }}>
        <div style={{ transform: `translateY(calc(${1 - t} * (100% + 0.3em)))` }}>{children}</div>
      </div>
    </div>
  )
}

/** Kinetic title: each word on its own mask, staggered 3 frames. */
export const Title: React.FC<{ lines: string[]; at: number; size: number; style?: CSSProperties }> = ({ lines, at, size, style }) => {
  let w = 0
  return (
    <div
      style={{
        fontFamily: F.display,
        fontWeight: 760,
        fontSize: size,
        lineHeight: 0.88,
        letterSpacing: '-0.025em',
        color: C.ink,
        ...style,
      }}
    >
      {lines.map((line) => (
        <div key={line} style={{ display: 'flex', gap: '0.24em', flexWrap: 'nowrap' }}>
          {line.split(' ').map((word) => (
            <MaskLine key={word} at={at + 3 * w++} style={{ flexShrink: 0, paddingRight: '0.14em', marginRight: '-0.14em' }}>
              {word}
            </MaskLine>
          ))}
        </div>
      ))}
    </div>
  )
}

export const mono = (size: number, color: string = C.inkDim): CSSProperties => ({
  fontFamily: F.mono,
  fontSize: size,
  fontWeight: 500,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  fontVariantNumeric: 'tabular-nums',
  color,
})

/** Kicker row: chapter index in accent, then the kicker from content.ts. */
export const Kicker: React.FC<{ index: string; text: string; chapter: ChapterId; at: number; size: number }> = ({
  index,
  text,
  chapter,
  at,
  size,
}) => (
  <MaskLine at={at} style={{ fontSize: size }}>
    <div style={{ ...mono(size), display: 'flex', alignItems: 'center', gap: size * 0.9 }}>
      <span style={{ color: ACCENT[chapter] }}>{index}</span>
      <span>{text}</span>
    </div>
  </MaskLine>
)

/** Layout scale: landscape type is set for 1920 wide, portrait for 1080 wide. */
export const useLayout = () => {
  const { width, height } = useVideoConfig()
  const portrait = height > width
  return { portrait, width, height, m: portrait ? 64 : 96 }
}
