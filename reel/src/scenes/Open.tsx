import { beat } from '../lib/beat'
import { Field } from '../lib/Field'
import { content } from '../lib/project'
import { fieldShapes } from '../lib/shapes'
import { MaskLine, mono, useLayout } from '../lib/Type'
import { ACCENT, C, F } from '../tokens'

// The positioning line minus its first sentence ("AI engineer."), which the wordmark already says.
const LINE = content.person.positioning.split('. ').slice(1).join('. ')

export const Open: React.FC = () => {
  const { portrait, m } = useLayout()
  const s = fieldShapes(portrait)
  return (
    <>
      <Field from={s.noise} to={s.wordmark} accent={ACCENT.intro} morph={[beat(1), beat(4)]} push={0.02} />
      <div style={{ position: 'absolute', left: m, right: m, bottom: portrait ? 260 : 150 }}>
        <MaskLine at={beat(6)} style={{ ...mono(portrait ? 24 : 21), marginBottom: portrait ? 28 : 22 }}>
          {content.person.location}
        </MaskLine>
        <MaskLine at={beat(6) + 4} style={{ fontSize: portrait ? 52 : 44 }}>
          <p
            style={{
              margin: 0,
              fontFamily: F.display,
              fontWeight: 400,
              fontSize: portrait ? 52 : 44,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: C.ink,
              maxWidth: portrait ? 900 : 980,
            }}
          >
            {LINE}
          </p>
        </MaskLine>
      </div>
    </>
  )
}
