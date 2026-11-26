import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Milliseconds to wait once in view, to stagger the items of a grid. */
  delay?: number
}

type RevealState = 'static' | 'hidden' | 'shown'

/**
 * Fades and slides its content up the first time it scrolls into view.
 *
 * It renders visible ('static') on the server and before hydration, so the content never depends on JavaScript.
 * After mount it hides only what is still below the fold, then shows it when it comes into view. Nothing moves
 * without IntersectionObserver or when the reader asks for reduced motion.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<RevealState>('static')

  useEffect(() => {
    const node = ref.current
    if (
      !node ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      node.getBoundingClientRect().top < window.innerHeight
    ) {
      return
    }
    setState('hidden')
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState('shown')
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      data-reveal={state}
      style={
        state === 'shown' && delay > 0
          ? { transitionDelay: `${delay}ms` }
          : undefined
      }
      className={cn(
        'transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none',
        'data-[reveal=hidden]:translate-y-8 data-[reveal=hidden]:opacity-0',
        className,
      )}
    >
      {children}
    </div>
  )
}
