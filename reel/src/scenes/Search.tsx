import { beat, useSceneLen } from '../lib/beat'
import { Chapter } from '../lib/Chapter'
import { Field } from '../lib/Field'
import { project } from '../lib/project'
import { fieldShapes } from '../lib/shapes'
import { useLayout } from '../lib/Type'
import { ACCENT } from '../tokens'

const p = project('resolve')

export const Search: React.FC = () => {
  const { portrait } = useLayout()
  const durationInFrames = useSceneLen()
  const s = fieldShapes(portrait)
  return (
    <>
      <Field
        from={s.wave}
        to={s.cloud}
        accent={ACCENT.search}
        morph={[0, beat(2)]}
        yaw={(f) => -0.25 + 0.6 * (f / durationInFrames)}
      />
      <Chapter chapter="search" index="03" kicker={p.kicker} title={p.title} summary={p.summary} maxWidth={760} />
    </>
  )
}
