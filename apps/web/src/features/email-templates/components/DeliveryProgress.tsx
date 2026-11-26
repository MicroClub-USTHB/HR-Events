import { RotateCcw } from 'lucide-react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McProgress, McProgressTrack } from '@/shared/components/ui/mc-progress'
import { countOf, toDeliveryProgress } from '../lib/deliveries'
import type { DeliveryCounts } from '../types'

interface DeliveryProgressProps {
  counts: DeliveryCounts
  /** The kind in words, lower case ("acceptance"). */
  kindLabel: string
  onResendFailed: () => void
  isResending: boolean
  /** Why the last "resend failed" did not work. */
  resendError: string | undefined
}

// Where the deliveries of one kind stand: a live bar while some are on their way, then what went out and what failed.
export function DeliveryProgress({
  counts,
  kindLabel,
  onResendFailed,
  isResending,
  resendError,
}: DeliveryProgressProps) {
  const progress = toDeliveryProgress(counts)
  if (progress.total === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      {progress.inFlight ? (
        <>
          <McProgress
            value={progress.done}
            max={progress.total}
            size="sm"
            aria-label={`Sending the ${kindLabel} emails`}
          >
            <McProgressTrack />
          </McProgress>
          <output className="paragraph-sm text-foreground">
            Sending: {progress.done} of {progress.total} done ({counts.sent}{' '}
            sent, {counts.failed} failed). This list refreshes by itself.
          </output>
        </>
      ) : (
        <output className="paragraph-sm text-foreground">
          {counts.failed === 0
            ? `All ${countOf(counts.sent, `${kindLabel} email`, `${kindLabel} emails`)} sent.`
            : progress.partialFailure
              ? `Partly sent: ${counts.sent} of ${progress.total} went out and ${counts.failed} failed.`
              : `${countOf(counts.failed, `${kindLabel} email`, `${kindLabel} emails`)} failed.`}
        </output>
      )}

      {counts.failed > 0 && (
        <div className="flex flex-col items-start gap-2">
          <McAlert
            variant="destructive"
            title={`${countOf(counts.failed, 'email', 'emails')} failed after every attempt`}
            description="Resending gives each one a fresh round of attempts. The emails that went out are not sent again."
          />
          {resendError && (
            <p role="alert" className="paragraph-sm text-destructive">
              {resendError}
            </p>
          )}
          <McButton
            variant="secondary"
            icon="leading"
            iconDefinition={<RotateCcw aria-hidden="true" />}
            isLoading={isResending}
            onClick={onResendFailed}
            className="min-h-11"
          >
            Resend {countOf(counts.failed, 'failed email', 'failed emails')}
          </McButton>
        </div>
      )}
    </div>
  )
}
