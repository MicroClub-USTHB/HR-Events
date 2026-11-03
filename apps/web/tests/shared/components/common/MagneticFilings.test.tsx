import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MagneticFilings } from '@/shared/components/common/MagneticFilings'

// jsdom has no layout: report a 64x64 box, which is a 2x2 grid of filings.
class FixedResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe() {
    this.callback(
      [{ contentRect: { width: 64, height: 64 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
  disconnect() {}
}

// jsdom has no canvas either: record the line ends the component draws.
const createContext = () => ({
  clearRect: vi.fn(),
  setTransform: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
})

const stubReducedMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
  }))

const movePointer = (x: number, y: number) =>
  act(() => {
    window.dispatchEvent(
      new MouseEvent('pointermove', { clientX: x, clientY: y }),
    )
  })

describe('MagneticFilings', () => {
  let context: ReturnType<typeof createContext>

  beforeEach(() => {
    context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    )
    vi.stubGlobal('ResizeObserver', FixedResizeObserver)
    // Run one frame per call so the loop cannot spin forever in a test.
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
      queueMicrotask(() => run(0))
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('draws a grid of filings hidden from assistive technology', () => {
    stubReducedMotion(false)
    render(<MagneticFilings />)

    expect(screen.getByTestId('magnetic-filings')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(context.stroke).toHaveBeenCalled()
  })

  it('turns the filings toward the pointer', async () => {
    stubReducedMotion(false)
    render(<MagneticFilings />)
    context.moveTo.mockClear()
    context.lineTo.mockClear()

    // Below the top-left filing: it starts turning from flat toward vertical (either way round), so its two ends no longer share a height.
    movePointer(0, 200)
    await act(() => Promise.resolve())

    const [, startY] = context.moveTo.mock.calls[0]
    const [, endY] = context.lineTo.mock.calls[0]
    expect(endY).not.toBeCloseTo(startY)
  })

  it('stays still when the user prefers reduced motion', async () => {
    stubReducedMotion(true)
    render(<MagneticFilings />)
    context.stroke.mockClear()

    movePointer(16, 200)
    await act(() => Promise.resolve())

    expect(context.stroke).not.toHaveBeenCalled()
  })
})
