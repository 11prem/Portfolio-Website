import { Component, useEffect, useEffectEvent, useState, type ComponentType, type ReactNode } from 'react'

/** loading → chunk (the WebGL code has arrived) → ready (shapes built, canvas mounted); off = no field at all. */
export type FieldStatus = 'loading' | 'chunk' | 'ready' | 'off'

/** Loader progress: the average of fonts ready, field chunk loaded and shapes built. No field counts as loaded. */
export function loadProgress(fontsReady: boolean, status: FieldStatus): number {
  const field = status === 'loading' ? 0 : status === 'chunk' ? 1 : 2
  return (Number(fontsReady) + field) / 3
}

/** True when a WebGL2 context can be created (the probe context is handed back at once). */
export function canWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext() // only probing; give the context back at once
    return !!gl
  } catch {
    return false
  }
}

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

type StageProps = { onReady: () => void; onLost: () => void }

/**
 * The particle field behind the film, kept out of the initial bundle: the WebGL chunk is a dynamic import.
 * No WebGL2, a failed import, a throwing canvas or a lost context all end in "off", and the chapters carry on
 * on the plain ground colour.
 */
export default function FieldLayer({ onStatus }: { onStatus: (status: FieldStatus) => void }) {
  const [Stage, setStage] = useState<ComponentType<StageProps> | null>(null)
  const [off, setOff] = useState(false)
  const fail = () => {
    setOff(true)
    onStatus('off')
  }
  const failFromEffect = useEffectEvent(fail)
  const report = useEffectEvent(onStatus)

  useEffect(() => {
    if (!canWebGL()) return failFromEffect()
    let live = true
    import('./FieldStage').then(
      (m) => {
        if (!live) return
        setStage(() => m.default)
        report('chunk')
      },
      () => live && failFromEffect(),
    )
    return () => {
      live = false
    }
  }, [])

  if (off || !Stage) return null
  return (
    <Boundary onError={fail}>
      <Stage onReady={() => onStatus('ready')} onLost={fail} />
    </Boundary>
  )
}
