import { CloudDownload, RefreshCw } from 'lucide-react'
import { McAlert } from '@/shared/components/ui/mc-alert'
import { McButton } from '@/shared/components/ui/mc-button'
import { McSkeleton } from '@/shared/components/ui/mc-skeleton'
import { toast } from '@/shared/components/ui/mc-sonner'
import { useCan } from '@/shared/hooks/use-can'
import { formatDateTime } from '@/shared/lib/date'
import { ApiError } from '@/shared/types'
import { toSubmissionActionError } from '../api/mappers'
import { useImportSubmissionsCsv, usePullSubmissions } from '../api/mutations'
import { useSubmissionStatus } from '../api/queries'
import { formatPullResult } from '../lib/pull'
import { ImportCsvAction } from './ImportCsvAction'

interface SubmissionStatusCardProps {
  formId: string
}

// The HR view of a form's registrations (issues #19 and #21): what is waiting for MCID, when the last pull ran,
// why it failed, and the two ways to ingest more (pull from MCID, or the interim CSV export).
// Only members who can manage the form may see it; the API enforces the same permission.
export function SubmissionStatusCard({ formId }: SubmissionStatusCardProps) {
  const canCreate = useCan('events.create')
  const status = useSubmissionStatus(formId, canCreate)
  const pull = usePullSubmissions(formId)
  const importCsv = useImportSubmissionsCsv(formId)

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

  const data = status.data
  const isPulling = pull.isPending
  const isImporting = importCsv.isPending
  const pullError = pull.isError
    ? toSubmissionActionError(
        pull.error,
        'The pull failed. Try again in a moment.',
      )
    : undefined
  // The API keeps the reason of the last failure; it is the card's error state until the next attempt succeeds.
  const lastErrorText = data?.lastError ?? null
  const showsStoredError =
    pullError === undefined &&
    lastErrorText !== null &&
    data?.webhookInactive !== true
  const retry = pullError !== undefined || lastErrorText !== null
  const waitingCount = data?.waitingCount ?? 0

  const pullNow = () => {
    // One ingestion at a time: a running import would make MCID refuse the pull with 409.
    importCsv.reset()
    pull.mutate(undefined, {
      onSuccess: (result) => toast.success(formatPullResult('Pulled', result)),
    })
  }

  return (
    <section
      aria-label="Registrations and pull"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="header-xs text-foreground">Registrations</h2>
          {status.isPending ? (
            // The status lines, at their final height, while the status is read.
            <McSkeleton
              rectangle
              height={40}
              className="w-72 max-w-full"
              aria-busy="true"
              aria-label="Reading the registration status"
            />
          ) : status.isError && data === undefined ? (
            <div className="flex flex-col items-start gap-2">
              <p role="alert" className="paragraph-sm text-destructive">
                The registration status could not be read.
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
          ) : data !== undefined ? (
            <>
              <p className="paragraph-sm text-muted-foreground">
                {data.lastPulledAt === null ? (
                  'Never pulled yet. Pull now to fetch the registrations Micro Club ID already holds.'
                ) : (
                  <>
                    Last pull:{' '}
                    <time dateTime={data.lastPulledAt.toISOString()}>
                      {formatDateTime(data.lastPulledAt)}
                    </time>
                  </>
                )}
              </p>
              <p className="paragraph-sm text-muted-foreground">
                {waitingCount === 0
                  ? 'No registration is waiting for Micro Club ID.'
                  : `${waitingCount} registration${waitingCount === 1 ? '' : 's'} waiting for Micro Club ID. They stay queued until it accepts them, and nobody has to submit again.`}
              </p>
              {status.isError && (
                <output className="paragraph-sm text-muted-foreground">
                  The status could not be refreshed: this is the last one read.
                </output>
              )}
            </>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          <McButton
            variant="primary"
            size="sm"
            icon="leading"
            iconDefinition={<CloudDownload aria-hidden="true" />}
            isLoading={isPulling}
            disabled={isImporting}
            // Keeps focus on the button while it is pending, so aria-busy is announced.
            focusableWhenDisabled
            aria-busy={isPulling || undefined}
            onClick={pullNow}
            className="min-h-11"
          >
            {retry ? 'Try again' : 'Pull now'}
          </McButton>
        </div>
      </div>

      {data?.webhookInactive && (
        <McAlert
          variant="destructive"
          title="The form's MCID webhook is inactive"
          description="Micro Club ID answered that the webhook no longer exists. Registrations stay queued until the form's webhook works again."
        />
      )}
      {data !== undefined && showsStoredError && (
        <McAlert
          variant="destructive"
          title="The last attempt failed"
          description={lastErrorText}
        />
      )}
      {pullError !== undefined && (
        <McAlert
          variant="destructive"
          title="The pull failed"
          description={pullError.message}
        />
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="paragraph-sm text-muted-foreground">
          Have an export from Micro Club ID? Import it as a CSV file.
        </p>
        <ImportCsvAction importCsv={importCsv} disabled={isPulling} />
      </div>
    </section>
  )
}
