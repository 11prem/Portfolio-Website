import FieldStage from '../field/FieldStage'
import type { ChapterId } from '../state/progress'

/** `/?still=<chapter>`: only capture-stills.mjs asks for this. Marks <html> once the settled frame has been presented. */
export default function StillShot({ chapter }: { chapter: ChapterId }) {
  const ready = () =>
    requestAnimationFrame(() => requestAnimationFrame(() => (document.documentElement.dataset.stillReady = chapter)))
  return <FieldStage still={chapter} onReady={ready} onLost={() => (document.documentElement.dataset.stillLost = '')} />
}
