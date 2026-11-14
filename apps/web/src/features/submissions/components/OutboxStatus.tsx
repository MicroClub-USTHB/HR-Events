import { RefreshCw } from 'lucide-react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { ApiError } from '@/shared/types'
import { useCan } from '@/shared/hooks/use-can'
import { useOutboxStatus } from '../api/queries'

// The HR view of the registration outbox (issue #19): how many registrations are waiting for MCID, and whether
// the webhook is refusing them. Only members who can manage the form may read it; the API enforces the same.
export function OutboxStatus({ formId }: { formId: string }) {
  const canCreate = useCan('events.create')
  const status = useOutboxStatus(formId, canCreate)

  if (!canCreate) {
    return null
  }

  // A permission revoked since the member's session was read: the server refuses, so the panel simply stays away.
  if (
    status.data === undefined &&
    status.error instanceof ApiError &&
    status.error.status === 403
  ) {
    return null
  }

  const waitingCount = status.data?.waitingCount ?? 0

  return (
    <section
      aria-label="Registration queue"
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="header-xs text-foreground">
          Registrations waiting for MCID
        </h2>
        <McButton
          variant="tertiary"
          size="sm"
          icon="leading"
          iconDefinition={<RefreshCw aria-hidden="true" />}
          isLoading={status.isFetching}
          onClick={() => void status.refetch()}
          className="min-h-11"
        >
          Refresh
        </McButton>
      </div>

      {status.isPending ? (
        <p aria-busy="true" className="paragraph-sm text-muted-foreground">
          Reading the queue…
        </p>
      ) : status.isError && status.data === undefined ? (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="paragraph-sm text-destructive">
            The registration queue could not be read.
          </p>
          <McButton
            variant="secondary"
            size="sm"
            isLoading={status.isFetching}
            onClick={() => void status.refetch()}
            className="min-h-11"
          >
            Try again
          </McButton>
        </div>
      ) : (
        <>
          <p className="paragraph-sm text-muted-foreground">
            {waitingCount === 0
              ? 'No registration is waiting: every answer reached Micro Club ID.'
              : `${waitingCount} registration${waitingCount === 1 ? '' : 's'} waiting for Micro Club ID. They stay queued until it accepts them, and nobody has to submit again.`}
          </p>
          {status.isError && (
            <output className="paragraph-sm text-muted-foreground">
              The count could not be refreshed: this is the last one read.
            </output>
          )}
          {status.data?.webhookInactive && (
            <McAlert
              variant="destructive"
              title="The form's MCID webhook is inactive"
              description="Micro Club ID answered that the webhook no longer exists. Registrations stay queued until the form's webhook works again."
            />
          )}
        </>
      )}
    </section>
  )
}
