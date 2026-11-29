import { beat } from '../lib/beat'
import { Field } from '../lib/Field'
import { content } from '../lib/project'
import { fieldShapes } from '../lib/shapes'
import { MaskLine, mono, Title, useLayout } from '../lib/Type'
import { ACCENT, C, F } from '../tokens'

const { name, title, links } = content.person
// Handles as people type them: no scheme, no www, no trailing slash.
const handle = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

export const Close: React.FC = () => {
  const { portrait, m } = useLayout()
  const s = fieldShapes(portrait)
  return (
    <>
      <Field from={s.lattice} to={s.horizon} accent={ACCENT.contact} morph={[0, beat(3)]} push={0.015} />
      <div style={{ position: 'absolute', left: m, right: m, top: portrait ? 300 : 150 }}>
        <Title lines={[name]} at={beat(1)} size={portrait ? 220 : 270} />
        <MaskLine at={beat(1) + 9} style={{ marginTop: portrait ? 30 : 26, fontSize: portrait ? 64 : 62 }}>
          <div style={{ fontFamily: F.display, fontWeight: 400, fontSize: portrait ? 64 : 62, letterSpacing: '-0.025em', color: C.ink }}>
            {title}
          </div>
        </MaskLine>
      </div>
      <div
        style={{
          position: 'absolute',
          left: m,
          // Landscape: under the title, clear of the horizon rows. Portrait: below the horizon.
          ...(portrait ? { bottom: 170 } : { top: 580 }),
          display: 'flex',
          flexDirection: portrait ? 'column' : 'row',
          gap: portrait ? 18 : 56,
        }}
      >
        {[
          ['GitHub', links.github],
          ['LinkedIn', links.linkedin],
        ].map(([label, url], i) => (
          <MaskLine key={url} at={beat(4) + 4 * i} style={{ fontSize: portrait ? 30 : 26 }}>
            <div style={{ display: 'flex', gap: 18, alignItems: 'baseline' }}>
              <span style={mono(portrait ? 22 : 18, ACCENT.contact)}>{label}</span>
              <span style={{ ...mono(portrait ? 30 : 26, C.ink), textTransform: 'none', letterSpacing: '0.01em' }}>{handle(url)}</span>
            </div>
          </MaskLine>
        ))}
      </div>
    </>
  )
}
