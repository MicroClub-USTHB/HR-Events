import type { EmailSendResult } from '../types'

interface Props {
  result: EmailSendResult
  onDismiss: () => void
}

export default function SendResultBanner({ result, onDismiss }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="demo-panel mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold text-[var(--palm)]">
          ✓ {result.queued} email{result.queued !== 1 ? 's' : ''} queued for delivery
        </span>
        {result.alreadySent > 0 && (
          <span className="text-[var(--sea-ink-soft)]">
            {result.alreadySent} already sent
          </span>
        )}
        {result.skippedStaff > 0 && (
          <span className="text-[var(--sea-ink-soft)]">
            {result.skippedStaff} staff skipped
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="demo-button demo-button-secondary self-end text-xs sm:self-auto"
        aria-label="Dismiss send result"
      >
        Dismiss
      </button>
    </div>
  )
}
