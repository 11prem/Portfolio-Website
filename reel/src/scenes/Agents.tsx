import { beat } from '../lib/beat'
import { Chapter } from '../lib/Chapter'
import { Field } from '../lib/Field'
import { project } from '../lib/project'
import { fieldShapes } from '../lib/shapes'
import { useLayout } from '../lib/Type'
import { ACCENT } from '../tokens'

// NDA: field shape plus generic title and kicker only.
const p = project('agents')

export const Agents: React.FC = () => {
  const { portrait } = useLayout()
  const s = fieldShapes(portrait)
  return (
    <>
      <Field from={s.wordmark} to={s.graph} accent={ACCENT.agents} morph={[0, beat(2)]} />
      <Chapter chapter="agents" index="01" kicker={p.kicker} title={p.title} />
    </>
  )
}
