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

type Props = { as?: ElementType; lines?: boolean; className?: string; children: ReactNode }

/**
 * Masked line reveal: each line slides up from behind its own clip once the element scrolls into view.
 * Pure IntersectionObserver + CSS. Reveals once; under reduced motion it renders final, with no inline styles.
 */
export default function Reveal({ as = 'div', lines = false, className, children }: Props) {
  const reduced = usePrefersReducedMotion()
  const [seen, setSeen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const shown = reduced || seen || typeof IntersectionObserver === 'undefined'

  useEffect(() => {
    const el = ref.current
    if (shown || !el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSeen(true)
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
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
