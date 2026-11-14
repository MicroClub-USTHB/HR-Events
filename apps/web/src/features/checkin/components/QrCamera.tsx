import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { CameraOff, VideoOff } from 'lucide-react'

type CameraState = 'starting' | 'live' | 'denied' | 'unavailable'

interface QrCameraProps {
  /** Called with the text of each decoded QR code; the parent decides whether to send it. */
  onDecode: (text: string) => void
}

// Permission refused by the volunteer or the browser (an insecure page also lands here).
const isDenied = (error: unknown) =>
  error instanceof DOMException &&
  (error.name === 'NotAllowedError' || error.name === 'SecurityError')

// The live camera preview. qr-scanner is loaded on demand, so the library stays out of every other page,
// and decodes in a web worker (or the browser's own BarcodeDetector when there is one).
export function QrCamera({ onDecode }: QrCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<CameraState>('starting')
  const handleDecode = useEffectEvent((text: string) => onDecode(text))

  useEffect(() => {
    const video = videoRef.current
    if (!video) {
      return
    }
    let cancelled = false
    let destroy: (() => void) | undefined

    void (async () => {
      try {
        const { default: QrScanner } = await import('qr-scanner')
        if (cancelled) {
          return
        }
        const scanner = new QrScanner(
          video,
          (result) => handleDecode(result.data),
          {
            preferredCamera: 'environment',
            maxScansPerSecond: 5,
            highlightScanRegion: true,
            returnDetailedScanResult: true,
          },
        )
        destroy = () => scanner.destroy()
        await scanner.start()
        if (!cancelled) {
          setState('live')
        }
      } catch (error) {
        if (!cancelled) {
          setState(isDenied(error) ? 'denied' : 'unavailable')
        }
      }
    })()

    return () => {
      cancelled = true
      destroy?.()
    }
  }, [])

  const problem =
    state === 'denied'
      ? {
          icon: <CameraOff aria-hidden="true" className="size-8" />,
          title: 'Camera access is blocked',
          text: 'Allow the camera for this site in the browser settings, or type the code below.',
        }
      : state === 'unavailable'
        ? {
            icon: <VideoOff aria-hidden="true" className="size-8" />,
            title: 'No camera available',
            text: 'This device or browser cannot open a camera here. Type the code below.',
          }
        : undefined

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-border bg-muted sm:aspect-video">
      <video
        ref={videoRef}
        className="size-full object-cover"
        muted
        playsInline
        aria-label="Camera preview"
        hidden={problem !== undefined}
      />
      {state === 'starting' && (
        <output className="absolute inset-0 flex items-center justify-center paragraph-md text-muted-foreground">
          Starting the camera…
        </output>
      )}
      {problem && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center"
        >
          <span className="text-muted-foreground">{problem.icon}</span>
          <p className="paragraph-lg font-medium text-foreground">
            {problem.title}
          </p>
          <p className="paragraph-md text-muted-foreground">{problem.text}</p>
        </div>
      )}
    </div>
  )
}
