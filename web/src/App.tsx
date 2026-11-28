import { lazy, Suspense } from 'react'

// Dev-only field review page; the DEV guard lets production builds drop the import entirely.
const FieldDebug =
  import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'field'
    ? lazy(() => import('./field/FieldDebug'))
    : null

export default function App() {
  if (FieldDebug)
    return (
      <Suspense fallback={null}>
        <FieldDebug />
      </Suspense>
    )
  return (
    <main>
      <h1>Prem B</h1>
    </main>
  )
}
