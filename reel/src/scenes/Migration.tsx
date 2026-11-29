import { beat } from '../lib/beat'
import { Chapter } from '../lib/Chapter'
import { Field } from '../lib/Field'
import { project } from '../lib/project'
import { fieldShapes } from '../lib/shapes'
import { useLayout } from '../lib/Type'
import { ACCENT } from '../tokens'

// NDA: field shape plus generic title and kicker only.
const p = project('migration')

export const Migration: React.FC = () => {
  const { portrait } = useLayout()
  const s = fieldShapes(portrait)
  return (
    <>
      <Field from={s.screen} to={s.lattice} accent={ACCENT.migration} morph={[0, beat(2)]} />
      <Chapter chapter="migration" index="05" kicker={p.kicker} title={p.title} />
    </>
  )
}
