// Dev-only morph review page (?debug=field). Imported dynamically behind import.meta.env.DEV.
import { useEffect, useMemo, useRef, useState } from 'react'
import FieldCanvas from './FieldCanvas'
import type { FieldBlend, Shapes } from './FieldPoints'
import { chooseCount } from './degrade'
import { palette } from './palette'
import type { ChapterId } from '../state/progress'
import { noiseShape } from './shapes/noise'
import { wordmarkShape } from './shapes/wordmark'
import { graphShape } from './shapes/graph'
import { waveformShape } from './shapes/waveform'
import { cloudShape } from './shapes/cloud'
import { screenShape } from './shapes/screen'
import { latticeShape } from './shapes/lattice'
import { horizonShape } from './shapes/horizon'
import { gridShape } from './shapes/grid'
import { rng } from './shapes/util'

const FONT = 'Host Grotesk Variable'

function buildTestSet(n: number): Shapes {
  const r = rng(11)
  const wave = Float32Array.from({ length: 220 }, (_, i) => {
    const env = Math.max(0, Math.sin(i / 23)) ** 0.6 * (0.4 + 0.6 * Math.abs(Math.sin(i / 71)))
    return env * (0.35 + 0.65 * r())
  })
  // Stand-in for UMAP coordinates: 90 anchors in 7 loose topic clusters.
  const centres = Array.from({ length: 7 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1])
  const anchors = Array.from({ length: 90 }, (_, i) => {
    const c = centres[i % 7]
    return [c[0] + (r() - 0.5) * 0.4, c[1] + (r() - 0.5) * 0.4, c[2] + (r() - 0.5) * 0.4] as [number, number, number]
  })
  return {
    noise: noiseShape(n),
    wordmark: wordmarkShape(n, ['PREM B', 'AI ENGINEER'], FONT),
    graph: graphShape(
      n,
      [
        { id: 'input', x: -6.4, y: 0.6 },
        { id: 'generator', x: -2.6, y: 0.6 },
        { id: 'validator', x: 1.2, y: 0.6 },
        { id: 'reviewer', x: 4.6, y: 0.6 },
        { id: 'memory', x: -0.7, y: -2.6 },
        { id: 'output', x: 6.6, y: -1.8 },
      ],
      [
        ['input', 'generator'],
        ['generator', 'validator'],
        ['validator', 'generator'],
        ['validator', 'reviewer'],
        ['reviewer', 'output'],
        ['memory', 'generator'],
        ['reviewer', 'memory'],
      ],
    ),
    waveform: waveformShape(n, wave),
    cloud: cloudShape(n, anchors),
    screen: screenShape(n, 3.6, 7.8, 0.5),
    lattice: latticeShape(n, 12, 7),
    horizon: horizonShape(n),
    grid: gridShape(n, 0.6),
  }
}

const EMPHASIS = ['wordmark']
const NAMES = ['noise', 'wordmark', 'graph', 'waveform', 'cloud', 'screen', 'lattice', 'horizon', 'grid']
const CHAPTERS = Object.keys(palette) as ChapterId[]

export default function FieldDebug() {
  const params = new URLSearchParams(location.search)
  const [count, setCount] = useState(
    () => Number(params.get('n')) || chooseCount({ width: innerWidth, cores: navigator.hardwareConcurrency ?? 8 }),
  )
  const [fontsReady, setFontsReady] = useState(false)
  const [from, setFrom] = useState(params.get('from') ?? 'noise')
  const [to, setTo] = useState(params.get('to') ?? 'wordmark')
  const [mix, setMix] = useState(Number(params.get('mix') ?? 0))
  const [accent, setAccent] = useState<ChapterId>((params.get('accent') as ChapterId) ?? 'agents')
  const still = params.has('still') ? params.get('still') !== '0' : undefined // else follows reduced motion

  useEffect(() => {
    document.fonts.load(`800 100px "${FONT}"`).finally(() => setFontsReady(true))
  }, [])

  const shapes = useMemo(() => {
    if (!fontsReady) return null
    const t = performance.now()
    const s = buildTestSet(count)
    console.info(`[field] built ${NAMES.length} shapes × ${count} pts in ${Math.round(performance.now() - t)} ms`)
    return s
  }, [count, fontsReady])

  const state = useRef<FieldBlend>({ from, to, mix, accents: [palette[accent], palette[accent]] })
  state.current = { from, to, mix, accents: [palette[accent], palette[accent]] }

  if (!shapes) return null
  const sel = { font: '11px/1 var(--f-mono)', background: 'var(--c-base-2)', color: 'var(--c-ink)', border: '1px solid var(--c-rule)' }
  return (
    <>
      <FieldCanvas
        count={count}
        shapes={shapes}
        blend={() => state.current}
        still={still}
        emphasis={EMPHASIS}
        onDegrade={(n) => {
          console.info(`[field] degrade -> ${n}`)
          setCount(n)
        }}
        onContextLost={() => console.warn('[field] context lost')}
      />
      <div
        data-field-debug
        style={{
          position: 'fixed',
          left: 12,
          bottom: 12,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          padding: 8,
          font: '11px/1 var(--f-mono)',
          textTransform: 'uppercase',
          background: 'var(--c-base)',
          border: '1px solid var(--c-rule)',
          zIndex: 10,
        }}
      >
        <select aria-label="from" value={from} onChange={(e) => setFrom(e.target.value)} style={sel}>
          {NAMES.map((n) => <option key={n}>{n}</option>)}
        </select>
        <select aria-label="to" value={to} onChange={(e) => setTo(e.target.value)} style={sel}>
          {NAMES.map((n) => <option key={n}>{n}</option>)}
        </select>
        <input aria-label="mix" type="range" min={0} max={1} step={0.001} value={mix} onChange={(e) => setMix(Number(e.target.value))} />
        <span>{mix.toFixed(2)}</span>
        <select aria-label="accent" value={accent} onChange={(e) => setAccent(e.target.value as ChapterId)} style={sel}>
          {CHAPTERS.map((n) => <option key={n}>{n}</option>)}
        </select>
        <span>{count.toLocaleString()} pts</span>
      </div>
    </>
  )
}
