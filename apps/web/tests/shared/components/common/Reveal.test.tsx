import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Reveal } from '@/shared/components/common/Reveal'

type ObserverCallback = (entries: { isIntersecting: boolean }[]) => void

function stubObserver() {
  const callbacks: ObserverCallback[] = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: ObserverCallback) {
        callbacks.push(callback)
      }
      observe() {}
      disconnect() {}
    },
  )
  return (isIntersecting: boolean) =>
    act(() => callbacks.forEach((cb) => cb([{ isIntersecting }])))
}

function stubMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
  }))
}

const below = () =>
  vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue({ top: 5000 } as DOMRect)

const wrapper = () => screen.getByText('Content').parentElement

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Reveal', () => {
  it('stays visible where IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    render(
      <Reveal>
        <p>Content</p>
      </Reveal>,
    )

    expect(wrapper()).toHaveAttribute('data-reveal', 'static')
  })

  it('hides content below the fold, then shows it once it scrolls into view', () => {
    stubMotion(false)
    below()
    const scrollIntoView = stubObserver()
    render(
      <Reveal delay={200}>
        <p>Content</p>
      </Reveal>,
    )

    expect(wrapper()).toHaveAttribute('data-reveal', 'hidden')
    scrollIntoView(true)
    expect(wrapper()).toHaveAttribute('data-reveal', 'shown')
    expect(wrapper()).toHaveStyle({ transitionDelay: '200ms' })
  })

  it('never moves anything for a reader who asks for reduced motion', () => {
    stubMotion(true)
    below()
    stubObserver()
    render(
      <Reveal>
        <p>Content</p>
      </Reveal>,
    )

    expect(wrapper()).toHaveAttribute('data-reveal', 'static')
  })
})
