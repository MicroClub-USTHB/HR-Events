import type { ReactNode } from 'react'
import { useId, useRef } from 'react'
import { useCan } from '@/shared/hooks/use-can'
import { LOG_SENDER_ONLY } from '../lib/deliveries'
import { SEND_PERMISSION } from '../types'
import type { DeliveryFilters, SendWorkflowOption } from '../types'
import { DeliveriesSection } from './DeliveriesSection'
import { EmailComposer } from './EmailComposer'
import { LogSenderWarning } from './LogSenderWarning'

interface EmailSendingPanelProps {
  eventId: string
  /** The event's workflows, from the route; undefined while they load or when they failed. */
  workflows: readonly SendWorkflowOption[] | undefined
  workflowsFailed: boolean
  /** The deliveries on screen, kept in the URL by the route. */
  filters: DeliveryFilters
  onFiltersChange: (filters: DeliveryFilters) => void
  /** Whether the API can only log emails; the contract's value by default. */
  logSenderOnly?: boolean
  /** Shown beside the sending card (the route puts the event's templates there), or alone without the right to send. */
  aside?: ReactNode
}

// The sending half of the Emails tab (S14). Every call here needs events.email.send: without it nothing is shown
// and nothing is requested. Hiding is a courtesy; the API refuses the calls (403) whatever the screen shows.
export function EmailSendingPanel({
  eventId,
  workflows,
  workflowsFailed,
  filters,
  onFiltersChange,
  logSenderOnly = LOG_SENDER_ONLY,
  aside,
}: EmailSendingPanelProps) {
  const canSend = useCan(SEND_PERMISSION)
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)

  if (!canSend) {
    return aside ?? null
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-6">
        <section
          aria-labelledby={headingId}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-1">
            <h2
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className="header-xs text-foreground outline-none"
            >
              Send emails
            </h2>
            <p className="paragraph-sm text-muted-foreground">
              Sending is manual: preview who gets the email, then confirm.
            </p>
          </div>
          {logSenderOnly && <LogSenderWarning />}
          <EmailComposer
            eventId={eventId}
            workflows={workflows}
            workflowsFailed={workflowsFailed}
            focusAfterSend={headingRef}
            // Show the progress of what was just sent.
            onSent={(kind) =>
              onFiltersChange({ kind, status: undefined, page: 1 })
            }
          />
        </section>
        {aside}
      </div>
      <div className="rounded-xl border border-border bg-card p-5">
        <DeliveriesSection
          eventId={eventId}
          filters={filters}
          onFiltersChange={onFiltersChange}
        />
      </div>
    </div>
  )
}
