import {
  Children,
  Fragment,
  createElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react'
import { usePrefersReducedMotion } from '../field/usePrefersReducedMotion'
import './Reveal.css'

/** Split at <br/> elements and at "\n" inside strings. Lines are never measured, so wrapping stays the browser's job. */
function splitLines(children: ReactNode): ReactNode[][] {
  const lines: ReactNode[][] = [[]]
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === 'br') return void lines.push([])
    if (typeof child !== 'string') return void lines[lines.length - 1].push(child)
    child.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([])
      if (part) lines[lines.length - 1].push(part)
    })
  })
  return lines.filter((l) => l.length > 0)
}

const DWELL_MS = 400

type Props = { as?: ElementType; lines?: boolean; className?: string; children: ReactNode }

/**
 * Masked line reveal: each line slides up from behind its own clip once the element scrolls into view.
 * Pure IntersectionObserver + CSS. Reveals once; under reduced motion it renders final, with no inline styles.
 */
export default function Reveal({ as = 'div', lines = false, className, children }: Props) {
  const reduced = usePrefersReducedMotion()
  const [seen, setSeen] = useState(false)
  if (reduced && !seen) setSeen(true) // reduced motion counts as seen, so switching it off later never re-hides
  const ref = useRef<HTMLElement>(null)
  const shown = seen || typeof IntersectionObserver === 'undefined'

  useEffect(() => {
    const el = ref.current
    if (shown || !el) return
    const reveal = () => setSeen(true)
    const main = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) reveal()
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    // An element parked in the last 10% (the foot of the page) never clears that margin. This one has
    // no margin and reveals it once it has stayed on screen for a moment.
    let dwell: ReturnType<typeof setTimeout> | undefined
    const edge = new IntersectionObserver((entries) => {
      clearTimeout(dwell)
      if (entries.at(-1)?.isIntersecting) dwell = setTimeout(reveal, DWELL_MS)
    })
    main.observe(el)
    edge.observe(el)
    return () => {
      clearTimeout(dwell)
      main.disconnect()
      edge.disconnect()
    }
  }, [shown])

  const groups = lines ? splitLines(children) : [[children]]
  return createElement(
    as,
    { ref, className: className ? `reveal ${className}` : 'reveal', 'data-state': shown ? 'in' : 'pending' },
    groups.map((group, i) => (
      <Fragment key={i}>
        {i > 0 && ' '}
        <span className="reveal__line">
          <span className="reveal__inner" style={reduced ? undefined : ({ '--i': i } as CSSProperties)}>
            {group}
          </span>
        </span>
      </Fragment>
    )),
  )
}
