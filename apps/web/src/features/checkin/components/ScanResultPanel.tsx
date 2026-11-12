import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { CircleCheck, CircleX, RefreshCw, TriangleAlert } from 'lucide-react'
import { McButton } from '@/shared/components/ui/mc-button'
import { cn } from '@/shared/lib/utils'
import { formatPersonType, formatTime } from '../lib/format'
import type { ScanFailure, ScanOutcome } from '../types'

type ScanResultPanelProps =
  | { outcome: ScanOutcome; onNext: () => void }
  | { failure: ScanFailure; onNext: () => void; onRetry: () => void }

const tone = {
  success: 'border-success bg-success text-success-foreground',
  warning: 'border-warning bg-warning text-warning-foreground',
  error: 'border-error bg-error text-error-foreground',
}

// The answer to one scan, in large type for a phone held at arm's length. Colour is never the only signal:
// every state has its own icon and heading.
export function ScanResultPanel(props: ScanResultPanelProps) {
  // The likely next action takes focus: retry after a lost scan, otherwise the next scan.
  const focusRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    focusRef.current?.focus()
  }, [])
  const retryable = 'failure' in props && props.failure.kind === 'retryable'

  let state: keyof typeof tone
  let icon: ReactNode
  let heading: string
  let body: ReactNode

  if ('outcome' in props) {
    const { outcome } = props
    state = outcome.alreadyCheckedIn ? 'warning' : 'success'
    icon = outcome.alreadyCheckedIn ? (
      <TriangleAlert aria-hidden="true" className="size-10 shrink-0" />
    ) : (
      <CircleCheck aria-hidden="true" className="size-10 shrink-0" />
    )
    heading = outcome.alreadyCheckedIn ? 'Already checked in' : 'Checked in'
    body = (
      <>
        <p className="header-sm">{outcome.person.name}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 paragraph-lg">
          <dt>Type</dt>
          <dd className="font-medium">
            {formatPersonType(outcome.person.type)}
          </dd>
          <dt>Team</dt>
          <dd className="font-medium">{outcome.person.team ?? 'No team'}</dd>
          <dt>{outcome.alreadyCheckedIn ? 'First arrival' : 'Arrival'}</dt>
          <dd className="font-medium">
            <time dateTime={outcome.checkedInAt.toISOString()}>
              {formatTime(outcome.checkedInAt)}
            </time>
          </dd>
        </dl>
      </>
    )
  } else {
    const { failure } = props
    state = 'error'
    icon = <CircleX aria-hidden="true" className="size-10 shrink-0" />
    heading = failure.kind === 'rejected' ? 'Not checked in' : 'Scan not sent'
    body = <p className="paragraph-lg">{failure.message}</p>
  }

  return (
    <section
      aria-labelledby="scan-result-heading"
      className={cn('flex flex-col gap-4 rounded-lg border-2 p-5', tone[state])}
    >
      <div className="flex items-center gap-3">
        {icon}
        <h2 id="scan-result-heading" className="header-md">
          {heading}
        </h2>
      </div>
      {body}
      <div className="flex flex-col gap-2 sm:flex-row">
        {'onRetry' in props && retryable && (
          <McButton
            ref={focusRef}
            size="xl"
            variant="secondary"
            className="min-h-12 w-full sm:w-auto"
            icon="leading"
            iconDefinition={<RefreshCw aria-hidden="true" />}
            onClick={props.onRetry}
          >
            Retry this scan
          </McButton>
        )}
        <McButton
          ref={retryable ? undefined : focusRef}
          size="xl"
          variant="secondary"
          className="min-h-12 w-full sm:w-auto"
          onClick={props.onNext}
        >
          Scan next
        </McButton>
      </div>
    </section>
  )
}
