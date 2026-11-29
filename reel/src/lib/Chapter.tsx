import type { CSSProperties } from 'react'
import { C, F, type ChapterId } from '../tokens'
import { beat } from './beat'
import { Kicker, MaskLine, Title, useLayout } from './Type'

type Props = {
  chapter: ChapterId
  index: string
  kicker: string
  title: string
  summary?: string
  /** Where the block sits in landscape; portrait always sits low, under the shape. */
  anchor?: 'top' | 'bottom'
  maxWidth?: number
}

/** Chapter type block: kicker, kinetic title, one summary line. Left-aligned on the margin, never centred. */
export const Chapter: React.FC<Props> = ({ chapter, index, kicker, title, summary, anchor = 'bottom', maxWidth = 820 }) => {
  const { portrait, m } = useLayout()
  const pos: CSSProperties = portrait
    ? { left: m, right: m, bottom: 170 }
    : anchor === 'top'
      ? { left: m, top: 168, width: maxWidth }
      : { left: m, bottom: 150, width: maxWidth }
  return (
    <div style={{ position: 'absolute', ...pos }}>
      <Kicker index={index} text={kicker} chapter={chapter} at={2} size={portrait ? 24 : 21} />
      <Title lines={split(title)} at={5} size={portrait ? 136 : 164} style={{ marginTop: portrait ? 34 : 30 }} />
      {summary && (
        <MaskLine at={beat(2)} style={{ marginTop: portrait ? 40 : 34, fontSize: portrait ? 36 : 29 }}>
          <p
            style={{
              margin: 0,
              fontFamily: F.display,
              fontWeight: 400,
              fontSize: portrait ? 36 : 29,
              lineHeight: 1.32,
              letterSpacing: '-0.01em',
              color: C.inkDim,
              maxWidth: portrait ? 900 : 640,
            }}
          >
            {summary}
          </p>
        </MaskLine>
      )}
    </div>
  )
}

/** Two lines at the space nearest the middle when the title is long; short titles stay on one line. */
const split = (t: string) => {
  if (t.length <= 12 || !t.includes(' ')) return [t]
  const mid = t.length / 2
  const at = [...t].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]
  return [t.slice(0, at), t.slice(at + 1)]
}
