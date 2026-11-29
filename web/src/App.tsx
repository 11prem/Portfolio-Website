import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './a11y/useReducedMotion'
import Static from './a11y/Static'
import About from './chapters/About'
import Contact from './chapters/Contact'
import Earlier from './chapters/Earlier'
import Intro from './chapters/Intro'
import { ORDER } from './chapters/Chapter'
import ProjectChapter from './chapters/ProjectChapter'
import Search from './chapters/Search'
import { useChapterBounds } from './chapters/useChapterBounds'
import ChapterRail from './chrome/ChapterRail'
import Clock from './chrome/Clock'
import Loader from './chrome/Loader'
import Nav from './chrome/Nav'
import FieldLayer, { loadProgress, type FieldStatus } from './field/FieldLayer'
import MicDemo from './mic/MicDemo'
import { usePanelRoute } from './panel/usePanelRoute'
import { lockScroll } from './scroll/useSmoothScroll'
import { useProgress } from './state/progress'
import { ReelLoop } from './video/Reel'

// Nothing paints the panel before a click, so it (and the motion library it shares with VideoScreen) stays out of the entry chunk.
const ProjectPanel = lazy(() => import('./panel/ProjectPanel'))

// Dev-only field review page; the DEV guard lets production builds drop the import entirely.
const FieldDebug =
  import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'field'
    ? lazy(() => import('./field/FieldDebug'))
    : null

// Capture mode for scripts/capture-stills.mjs (`/?still=<chapter>`): one settled field frame, nothing else. Normal visits never see it.
const stillChapter = ORDER.find((id) => id === new URLSearchParams(location.search).get('still'))
const StillShot = stillChapter ? lazy(() => import('./a11y/StillShot')) : null

const FONT_TIMEOUT_MS = 3000

// Naming the families makes the browser request them before `fonts.ready` is read (it resolves at once when
// nothing has been requested yet). The timeout keeps a stalled font from trapping the visitor behind the curtain.
function useFontsReady(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const fonts = document.fonts
    const loaded = fonts
      ? Promise.all(['Host Grotesk Variable', 'JetBrains Mono Variable'].map((f) => fonts.load(`1em "${f}"`))).then(
          () => fonts.ready,
        )
      : Promise.resolve()
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS))
    void Promise.race([loaded.catch(() => {}), timeout]).then(() => setReady(true))
  }, [])
  return ready
}

/** The fixed clock steps aside where chapter text runs through its corner (see chapters.css). */
function ClockSlot() {
  return (
    <div className="clock-slot" data-chapter={useProgress().active}>
      <Clock />
    </div>
  )
}

function Site() {
  const fontsReady = useFontsReady()
  const reduced = useReducedMotion()
  const [fieldStatus, setField] = useState<FieldStatus>('loading')
  const field = reduced ? 'off' : fieldStatus // reduced motion: no field at all, so its chunk is never imported
  const [loading, setLoading] = useState(true)
  const { openId, open, close } = usePanelRoute()
  const panelOpen = openId !== null
  const main = useRef<HTMLElement>(null)
  useChapterBounds(main)
  useEffect(() => (loading ? lockScroll() : undefined), [loading])
  useEffect(() => {
    if (!loading) void import('./panel/ProjectPanel') // a few KB: fetched once the curtain is up so the first click doesn't wait on the network
  }, [loading])

  return (
    <>
      {reduced ? null : <FieldLayer onStatus={setField} />}
      {field === 'off' && <Static />}
      <Loader progress={loadProgress(fontsReady, field)} onDone={() => setLoading(false)} />
      <Nav />
      <ChapterRail />
      <ClockSlot />
      <main ref={main} data-field={field}>
        <Intro />
        <ProjectChapter id="agents" bias="left" onOpen={open} paused={panelOpen} />
        <ProjectChapter id="meetassist" bias="right" onOpen={open} paused={panelOpen} slot={<div className="slot" data-slot="mic"><MicDemo /></div>} />
        <Search onOpen={open} />
        <ProjectChapter id="uomi" bias="right" onOpen={open} paused={panelOpen} />
        <ProjectChapter id="migration" bias="left" onOpen={open} paused={panelOpen} />
        <Earlier onOpen={open} />
        <About />
        <ReelLoop />
        <Contact />
      </main>
      <Suspense fallback={null}>
        <ProjectPanel id={openId} onClose={close} />
      </Suspense>
    </>
  )
}

export default function App() {
  if (StillShot && stillChapter)
    return (
      <Suspense fallback={null}>
        <StillShot chapter={stillChapter} />
      </Suspense>
    )
  if (FieldDebug)
    return (
      <Suspense fallback={null}>
        <FieldDebug />
      </Suspense>
    )
  return <Site />
}
