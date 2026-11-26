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

// A faint tint of the status colour with the regular foreground keeps the text readable; the icon, the status
// line and the border carry the colour. Colour is never the only signal: every state has its own icon and words.
const tone = {
  success: {
    panel: 'border-success/40 bg-success/5',
    badge: 'bg-success/15 text-success',
  },
  warning: {
    panel: 'border-warning/40 bg-warning/5',
    badge: 'bg-warning/15 text-warning',
  },
  error: {
    panel: 'border-error/40 bg-error/5',
    badge: 'bg-error/15 text-error',
  },
}

// The answer to one scan, readable at arm's length: who it is in large type, the status above it, and the
// next action as one large button.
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
      <TriangleAlert aria-hidden="true" className="size-5" />
    ) : (
      <CircleCheck aria-hidden="true" className="size-5" />
    )
    heading = outcome.alreadyCheckedIn ? 'Already checked in' : 'Checked in'
    const facts = [
      { term: 'Type', value: formatPersonType(outcome.person.type) },
      { term: 'Team', value: outcome.person.team ?? 'No team' },
      {
        term: outcome.alreadyCheckedIn ? 'First arrival' : 'Arrival',
        value: (
          <time dateTime={outcome.checkedInAt.toISOString()}>
            {formatTime(outcome.checkedInAt)}
          </time>
        ),
      },
    ]
    body = (
      <>
        <p className="font-display text-2xl leading-tight font-semibold tracking-tight break-words text-foreground sm:text-3xl">
          {outcome.person.name}
        </p>
        <dl className="grid grid-cols-3 gap-3">
          {facts.map(({ term, value }) => (
            <div key={term} className="flex min-w-0 flex-col gap-0.5">
              <dt className="paragraph-xs text-muted-foreground">{term}</dt>
              <dd className="paragraph-md truncate font-medium text-foreground tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </>
    )
  } else {
    const { failure } = props
    state = 'error'
    icon = <CircleX aria-hidden="true" className="size-5" />
    heading = failure.kind === 'rejected' ? 'Not checked in' : 'Scan not sent'
    body = (
      <p className="paragraph-lg font-medium text-foreground">
        {failure.message}
      </p>
    )
  }

  return (
    <section
      aria-labelledby="scan-result-heading"
      className={cn(
        'flex flex-col gap-4 rounded-xl border p-4 sm:p-5',
        tone[state].panel,
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-full',
            tone[state].badge,
          )}
        >
          {icon}
        </span>
        <h2
          id="scan-result-heading"
          className="paragraph-md font-semibold text-foreground"
        >
          {heading}
        </h2>
      </div>
      {body}
      <div className="flex flex-col gap-2 sm:flex-row">
        {'onRetry' in props && retryable && (
          <McButton
            ref={focusRef}
            size="xl"
            className="min-h-14 w-full sm:flex-1"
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
          variant={retryable ? 'secondary' : 'primary'}
          className="min-h-14 w-full sm:flex-1"
          onClick={props.onNext}
        >
          Scan next
        </McButton>
      </div>
    </section>
  )
}
