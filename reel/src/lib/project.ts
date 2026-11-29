import { content } from '../../../web/src/content'
import type { ProjectId } from '../../../web/src/content.types'

/** Copy comes from web/src/content.ts only. NDA projects expose title and kicker, nothing else. */
export function project(id: ProjectId) {
  const p = content.projects.find((x) => x.id === id)
  if (!p) throw new Error(`no project ${id}`)
  return p.nda ? { title: p.title, kicker: p.kicker, summary: undefined } : { title: p.title, kicker: p.kicker, summary: p.summary }
}

export { content }
