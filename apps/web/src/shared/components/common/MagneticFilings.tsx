import { useEffect, useRef } from 'react'

// Space between filings, in pixels.
const GAP = 24
// Length of a filing at rest, in pixels.
const LENGTH = 2
// Distance at which a filing stops reacting to the pointer, in pixels.
const REACH = 360
// Share of the remaining turn covered each frame: higher follows faster, lower glides more.
const EASE = 0.3

interface Filing {
  x: number
  y: number
  angle: number
  pull: number
}

// Decorative landing background: a grid of short lines that turn toward the pointer, like iron filings around a magnet.
// Drawn on one canvas by a frame loop that eases each filing toward its target and stops once everything has settled.
export function MagneticFilings() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      return
    }
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let width = 0
    let height = 0
    let filings: Filing[] = []
    let pointer: { x: number; y: number } | null = null
    let frame = 0

    const draw = () => {
      context.clearRect(0, 0, width, height)
      // The colour comes from the canvas's `text-primary` class, so it follows the theme.
      context.strokeStyle = getComputedStyle(canvas).color
      context.lineWidth = 2
      context.lineCap = 'round'
      for (const filing of filings) {
        const half = (LENGTH / 2) * (1 + filing.pull)
        const dx = Math.cos(filing.angle) * half
        const dy = Math.sin(filing.angle) * half
        context.globalAlpha = 0.2 + filing.pull * 0.6
        context.beginPath()
        context.moveTo(filing.x - dx, filing.y - dy)
        context.lineTo(filing.x + dx, filing.y + dy)
        context.stroke()
      }
    }

    const step = () => {
      frame = 0
      if (!pointer) {
        return
      }
      let moving = false
      for (const filing of filings) {
        const dx = pointer.x - filing.x
        const dy = pointer.y - filing.y
        // A filing looks the same both ways round, so it never turns more than a quarter turn.
        const turn =
          ((((Math.atan2(dy, dx) - filing.angle) % Math.PI) + 1.5 * Math.PI) %
            Math.PI) -
          Math.PI / 2
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / REACH) - filing.pull
        filing.angle += turn * EASE
        filing.pull += pull * EASE
        if (Math.abs(turn) > 0.001 || Math.abs(pull) > 0.001) {
          moving = true
        }
      }
      draw()
      if (moving) {
        frame = requestAnimationFrame(step)
      }
    }

    const resizeObserver = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width
      height = entry.contentRect.height
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      filings = []
      for (let y = GAP / 2; y < height + GAP / 2; y += GAP) {
        for (let x = GAP / 2; x < width + GAP / 2; x += GAP) {
          filings.push({ x, y, angle: 0, pull: 0 })
        }
      }
      draw()
    })
    resizeObserver.observe(canvas)

    // Redraw when the theme switches between light and dark.
    const themeObserver = new MutationObserver(draw)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      if (!frame) {
        frame = requestAnimationFrame(step)
      }
    }
    if (!reduceMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
    }

    return () => {
      resizeObserver.disconnect()
      themeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="magnetic-filings"
      className="pointer-events-none fixed inset-0 -z-20 size-full text-primary"
    />
  )
}
