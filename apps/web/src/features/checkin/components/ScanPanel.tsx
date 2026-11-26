import { useEffect, useReducer, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Camera,
  CameraOff,
  LoaderCircle,
  ScanLine,
  WifiOff,
} from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'
import { McInput } from '@/shared/components/ui/mc-input'
import { toScanFailure } from '../api/mappers'
import { useScanToken } from '../api/mutations'
import { useOnline } from '../lib/use-online'
import type { ScanFailure, ScanOutcome } from '../types'
import { QrCamera } from './QrCamera'
import { ScanResultPanel } from './ScanResultPanel'

// After this long without an answer the volunteer is offered to send the same scan again.
export const SLOW_SCAN_MS = 6000

type ScanState =
  | { status: 'ready' }
  | { status: 'sending'; token: string; attempt: number; slow: boolean }
  | { status: 'done'; outcome: ScanOutcome }
  | { status: 'failed'; token: string; failure: ScanFailure }

type ScanAction =
  | { type: 'send'; token: string; attempt: number }
  | { type: 'slow' }
  | { type: 'done'; outcome: ScanOutcome }
  | { type: 'failed'; failure: ScanFailure }
  | { type: 'reset' }

function scanReducer(state: ScanState, action: ScanAction): ScanState {
  switch (action.type) {
    case 'send':
      return {
        status: 'sending',
        token: action.token,
        attempt: action.attempt,
        slow: false,
      }
    case 'slow':
      return state.status === 'sending' ? { ...state, slow: true } : state
    case 'done':
      return { status: 'done', outcome: action.outcome }
    case 'failed':
      return state.status === 'sending'
        ? { status: 'failed', token: state.token, failure: action.failure }
        : state
    case 'reset':
      return { status: 'ready' }
  }
}

interface ScanPanelProps {
  eventId: string
}

// One scan at a time: while a scan is sent or its answer is shown, new codes are ignored, so a code held in
// front of the camera is never sent twice. A stalled scan can be resent: the API answers a repeat with
// "already checked in" and never records a second arrival, so resending is safe.
export function ScanPanel({ eventId }: ScanPanelProps) {
  const scan = useScanToken(eventId)
  const online = useOnline()
  const [state, dispatch] = useReducer(scanReducer, { status: 'ready' })
  const [cameraOn, setCameraOn] = useState(false)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string>()
  const inFlight = useRef<AbortController | null>(null)
  const attempts = useRef(0)
  const codeInput = useRef<HTMLInputElement>(null)

  // Leaving the page drops a scan still in flight.
  useEffect(() => () => inFlight.current?.abort(), [])

  // A scan without an answer for a while becomes "slow": the retry appears.
  const attempt = state.status === 'sending' ? state.attempt : undefined
  useEffect(() => {
    if (attempt === undefined) {
      return
    }
    const timer = setTimeout(() => dispatch({ type: 'slow' }), SLOW_SCAN_MS)
    return () => clearTimeout(timer)
  }, [attempt])

  function send(token: string) {
    // A retry replaces the stalled request; its late answer, if any, is ignored.
    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller
    attempts.current += 1
    dispatch({ type: 'send', token, attempt: attempts.current })
    scan
      .mutateAsync({ token, signal: controller.signal })
      .then((outcome) => {
        if (inFlight.current === controller) {
          dispatch({ type: 'done', outcome })
        }
      })
      .catch((error: unknown) => {
        if (inFlight.current === controller) {
          dispatch({ type: 'failed', failure: toScanFailure(error) })
        }
      })
      .finally(() => {
        if (inFlight.current === controller) {
          inFlight.current = null
        }
      })
  }

  function onDecode(text: string) {
    // The camera decodes several times a second: the ref also stops a second code that arrives
    // before the screen has left "ready".
    if (
      state.status === 'ready' &&
      inFlight.current === null &&
      text.trim() !== ''
    ) {
      send(text.trim())
    }
  }

  function onSubmitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = code.trim()
    if (token === '') {
      setCodeError("Enter the person's check-in code.")
      return
    }
    setCodeError(undefined)
    send(token)
  }

  function next() {
    setCode('')
    dispatch({ type: 'reset' })
    // The focused "Scan next" button unmounts: keep keyboard users on the code field, not the page top.
    codeInput.current?.focus()
  }

  const busy = state.status === 'sending'

  return (
    <section
      aria-labelledby="scanner-heading"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <h2
        id="scanner-heading"
        className="font-display text-base font-semibold text-foreground"
      >
        Scanner
      </h2>

      {!online && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-warning bg-warning/10 p-3 paragraph-sm text-foreground"
        >
          <WifiOff
            aria-hidden="true"
            className="size-5 shrink-0 text-warning"
          />
          You are offline. Scans cannot be recorded until the connection is
          back.
        </p>
      )}

      {/* The answer to the last scan sits above the camera, where the volunteer is already looking. */}
      <div aria-live="polite">
        {state.status === 'sending' && (
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted p-5">
            <p className="flex items-center gap-3 header-xs text-foreground">
              <LoaderCircle
                aria-hidden="true"
                className="size-6 shrink-0 animate-spin"
              />
              Checking the code…
            </p>
            {state.slow && (
              <>
                <p className="paragraph-md text-muted-foreground">
                  This is taking longer than usual. The connection may be weak.
                  Sending the same scan again is safe.
                </p>
                <McButton
                  size="xl"
                  variant="secondary"
                  className="min-h-14 w-full sm:w-auto"
                  onClick={() => send(state.token)}
                >
                  Send again
                </McButton>
              </>
            )}
          </div>
        )}
        {state.status === 'done' && (
          <ScanResultPanel outcome={state.outcome} onNext={next} />
        )}
        {state.status === 'failed' && (
          <ScanResultPanel
            failure={state.failure}
            onNext={next}
            onRetry={() => send(state.token)}
          />
        )}
      </div>

      <section aria-label="Camera" className="flex flex-col gap-3">
        {cameraOn ? (
          <QrCamera onDecode={onDecode} />
        ) : (
          // A short placeholder while the camera is off: the answer to a scan stays the biggest thing on screen.
          <div className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted px-6 py-10 text-center">
            <ScanLine aria-hidden="true" className="size-10 text-primary" />
            <p className="paragraph-sm text-muted-foreground">
              The camera is off. Start it and hold a QR code in front of it.
            </p>
          </div>
        )}
        <McButton
          size="xl"
          variant={cameraOn ? 'secondary' : 'primary'}
          className="min-h-14 w-full"
          icon="leading"
          iconDefinition={
            cameraOn ? (
              <CameraOff aria-hidden="true" />
            ) : (
              <Camera aria-hidden="true" />
            )
          }
          onClick={() => setCameraOn((on) => !on)}
        >
          {cameraOn ? 'Stop camera' : 'Start camera'}
        </McButton>
      </section>

      <form
        noValidate
        onSubmit={onSubmitCode}
        className="flex flex-col gap-3 border-t border-border pt-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <McInput
            ref={codeInput}
            label="Type the code instead"
            description="For a QR code that will not scan, or a handheld scanner."
            value={code}
            onChange={(event) => setCode(event.target.value)}
            error={codeError}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            // McInput sizes the field itself: 48 px tall, 16 px text (no iOS zoom on focus).
            className="min-w-0 flex-1 [&_[data-slot=input]]:h-12 [&_[data-slot=input]]:font-mono [&_[data-slot=input]]:text-base"
          />
          <McButton
            type="submit"
            size="xl"
            variant="secondary"
            className="min-h-12 w-full sm:mt-6.5 sm:w-auto"
            disabled={busy || state.status !== 'ready'}
          >
            Check in
          </McButton>
        </div>
      </form>
    </section>
  )
}
