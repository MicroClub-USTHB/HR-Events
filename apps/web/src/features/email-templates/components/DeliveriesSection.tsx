import { Inbox, RefreshCw } from 'lucide-react'
import { useId } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Pager } from '@/shared/components/common/Pager'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { toast } from '@/shared/components/ui/mc-sonner'
import { toEmailSendError } from '../api/mappers'
import { useResendEmail, useResendFailedEmails } from '../api/mutations'
import {
  DELIVERY_PAGE_SIZE,
  useDeliveryCounts,
  useEmailDeliveries,
} from '../api/queries'
import { STATUS_LABELS, countOf } from '../lib/deliveries'
import { KIND_LABELS } from '../lib/labels'
import { SEND_STATUSES, TEMPLATE_KINDS } from '../types'
import type { DeliveryFilters, SendStatus } from '../types'
import { DeliveriesTable } from './DeliveriesTable'
import { DeliveryProgress } from './DeliveryProgress'
import { LabelledSelect } from './LabelledSelect'
import { TemplateListSkeleton } from './TemplateListSkeleton'

interface DeliveriesSectionProps {
  eventId: string
  filters: DeliveryFilters
  onFiltersChange: (filters: DeliveryFilters) => void
}

const kindItems = TEMPLATE_KINDS.map((kind) => ({
  value: kind,
  label: KIND_LABELS[kind],
}))

// Select values are strings; this one stands for "no status filter".
const ALL = 'all'
const statusItems: { value: SendStatus | typeof ALL; label: string }[] = [
  { value: ALL, label: 'Every status' },
  ...SEND_STATUSES.map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  })),
]

// Per-recipient status of one email kind (S14): progress, failures to resend, and the paged list.
export function DeliveriesSection({
  eventId,
  filters,
  onFiltersChange,
}: DeliveriesSectionProps) {
  const headingId = useId()
  const counts = useDeliveryCounts(eventId, filters.kind)
  const list = useEmailDeliveries(eventId, filters)
  const resend = useResendEmail()
  const resendFailed = useResendFailedEmails()
  const kindLabel = KIND_LABELS[filters.kind].toLowerCase()

  function retry() {
    void list.refetch()
    counts.refetch()
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="header-xs text-foreground">
          Deliveries
        </h2>
        <McButton
          variant="tertiary"
          size="sm"
          icon="leading"
          iconDefinition={<RefreshCw aria-hidden="true" />}
          isLoading={list.isFetching || counts.isFetching}
          onClick={retry}
          className="min-h-11"
        >
          Refresh
        </McButton>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
        <LabelledSelect
          label="Email kind"
          items={kindItems}
          value={filters.kind}
          // A new kind or status starts again from the first page.
          onChange={(kind) => onFiltersChange({ ...filters, kind, page: 1 })}
        />
        <LabelledSelect
          label="Status"
          items={statusItems}
          value={filters.status ?? ALL}
          onChange={(status) =>
            onFiltersChange({
              ...filters,
              status: status === ALL ? undefined : status,
              page: 1,
            })
          }
        />
      </div>

      {counts.counts && (
        <DeliveryProgress
          counts={counts.counts}
          kindLabel={kindLabel}
          isResending={resendFailed.isPending}
          resendError={
            resendFailed.isError
              ? toEmailSendError(resendFailed.error)
              : undefined
          }
          onResendFailed={() =>
            resendFailed.mutate(
              { eventId, kind: filters.kind },
              {
                onSuccess: ({ resent }) =>
                  toast.success(
                    resent === 0
                      ? 'No failed email was left to resend.'
                      : `${countOf(resent, 'failed email', 'failed emails')} queued again.`,
                  ),
              },
            )
          }
        />
      )}

      {/* Without counts the progress and "Resend failed" are hidden: say why. A failed list already says it. */}
      {counts.counts === undefined && counts.isError && !list.isError && (
        <McAlert
          variant="destructive"
          title="The delivery progress could not be loaded"
          description="The failures cannot be resent all at once until it loads. Press Refresh to try again."
        />
      )}

      {resend.isError && (
        <McAlert
          variant="destructive"
          title="The email was not resent"
          description={toEmailSendError(resend.error)}
        />
      )}

      {list.data === undefined ? (
        list.isError ? (
          <div className="flex flex-col items-start gap-3">
            <McAlert
              variant="destructive"
              title="The deliveries could not be loaded"
              description={toEmailSendError(list.error)}
            />
            <McButton
              variant="secondary"
              isLoading={list.isFetching}
              onClick={retry}
              className="min-h-11"
            >
              Retry
            </McButton>
          </div>
        ) : (
          <TemplateListSkeleton label="Loading the deliveries" />
        )
      ) : list.data.data.length === 0 ? (
        filters.status ? (
          <EmptyState
            icon={<Inbox />}
            title={`No ${STATUS_LABELS[filters.status].toLowerCase()} ${kindLabel} email`}
            action={
              <McButton
                variant="secondary"
                onClick={() =>
                  onFiltersChange({ ...filters, status: undefined, page: 1 })
                }
                className="min-h-11"
              >
                Show every status
              </McButton>
            }
          />
        ) : (
          <EmptyState
            icon={<Inbox />}
            title="Nobody is waiting for this email"
            description={`No ${kindLabel} email has been sent for this event yet.`}
          />
        )
      ) : (
        <>
          {list.isError && (
            <output className="paragraph-sm text-muted-foreground">
              The list could not be refreshed: this is the last one read.
            </output>
          )}
          <DeliveriesTable
            rows={list.data.data}
            resendingId={resend.isPending ? resend.variables.id : undefined}
            onResend={(row) =>
              resend.mutate(
                { id: row.id, eventId },
                {
                  onSuccess: () =>
                    toast.success(
                      `The email to ${row.recipientName} is queued again.`,
                    ),
                },
              )
            }
          />
          {list.data.total > DELIVERY_PAGE_SIZE && (
            <Pager
              page={filters.page}
              pageSize={DELIVERY_PAGE_SIZE}
              total={list.data.total}
              unit={{ one: 'delivery', other: 'deliveries' }}
              label="Deliveries pages"
              onPageChange={(page) => onFiltersChange({ ...filters, page })}
            />
          )}
        </>
      )}
    </section>
  )
}
