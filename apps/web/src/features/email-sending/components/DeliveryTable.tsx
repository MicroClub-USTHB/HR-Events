import { useState, useMemo, useCallback } from 'react'
import { useDeliveries, useResendOne, useResendFailed } from '../api/email-queries'
import DeliveryStatusBadge from './DeliveryStatusBadge'
import SendConfirmDialog from './SendConfirmDialog'
import { DeliveryStatus, EmailKind } from '../types'
import type { DeliveryRecord, DeliveryStatus as DeliveryStatusType } from '../types'
import { ApiError } from '@/shared/types'

interface Props {
  eventId: string
  kind: EmailKind | ''
  canSend: boolean
}

const ALL_STATUSES: DeliveryStatusType[] = [
  DeliveryStatus.pending,
  DeliveryStatus.sending,
  DeliveryStatus.sent,
  DeliveryStatus.failed,
]

function formatErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 403) return 'You do not have permission to perform this action.'
    if (err.status === 401) return 'Authentication required. Please log in again.'
    if (err.status === 404) return 'The requested resource was not found.'
    return `Error ${err.status}: ${err.message}`
  }
  return 'An unexpected error occurred.'
}

export default function DeliveryTable({ eventId, kind, canSend }: Props) {
  const [statusFilter, setStatusFilter] = useState<DeliveryStatusType | ''>('')
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)

  // Query deliveries with automatic 5s polling when active deliveries (pending/sending) exist
  const deliveriesQuery = useDeliveries(
    eventId
      ? {
          eventId,
          status: statusFilter || undefined,
          kind: (kind as EmailKind) || undefined,
        }
      : null,
    {
      refetchInterval: (query) => {
        const data = query.state.data?.data
        const hasActive = data?.some(
          (r) => r.status === DeliveryStatus.pending || r.status === DeliveryStatus.sending,
        )
        return hasActive ? 5000 : false
      },
    },
  )

  const records: DeliveryRecord[] = deliveriesQuery.data?.data ?? []

  const failedCount = useMemo(
    () => records.filter((r) => r.status === DeliveryStatus.failed).length,
    [records],
  )

  const resendOneMutation = useResendOne()
  const resendFailedMutation = useResendFailed()

  const handleResendOne = useCallback(
    (id: string) => {
      if (resendOneMutation.isPending) return
      resendOneMutation.mutate(id)
    },
    [resendOneMutation],
  )

  const handleBulkResend = useCallback(() => {
    if (resendFailedMutation.isPending || !kind) return
    resendFailedMutation.mutate(
      { eventId, kind: kind as (typeof EmailKind)[keyof typeof EmailKind] },
      { onSettled: () => setBulkConfirmOpen(false) },
    )
  }, [resendFailedMutation, eventId, kind])

  if (!eventId) return null

  return (
    <section className="mt-6" aria-label="Delivery records">
      {/* Toolbar */}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h3 className="demo-section-title flex-shrink-0">Delivery status</h3>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <label htmlFor="delivery-status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="delivery-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DeliveryStatusType | '')}
            className="demo-select demo-input-fit text-sm"
          >
            <option value="">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        {canSend && failedCount > 0 && (
          <button
            type="button"
            onClick={() => setBulkConfirmOpen(true)}
            disabled={resendFailedMutation.isPending}
            className="demo-button demo-button-danger text-sm"
            aria-busy={resendFailedMutation.isPending}
          >
            {resendFailedMutation.isPending ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                Resending…
              </>
            ) : (
              `Resend ${failedCount} failed`
            )}
          </button>
        )}
      </div>

      {/* Error banner */}
      {resendOneMutation.isError && (
        <div className="demo-alert demo-alert-danger mb-3" role="alert">
          <p className="m-0 text-sm">{formatErrorMessage(resendOneMutation.error)}</p>
        </div>
      )}
      {resendFailedMutation.isError && (
        <div className="demo-alert demo-alert-danger mb-3" role="alert">
          <p className="m-0 text-sm">{formatErrorMessage(resendFailedMutation.error)}</p>
        </div>
      )}

      {/* Resend result */}
      {resendFailedMutation.isSuccess && (
        <div className="demo-panel mb-3" role="status" aria-live="polite">
          <p className="m-0 text-sm">
            <span className="font-semibold text-[var(--palm)]">
              ✓ {resendFailedMutation.data.data.resent} re-queued
            </span>
            {resendFailedMutation.data.data.skipped > 0 && (
              <span className="ml-2 text-[var(--sea-ink-soft)]">
                ({resendFailedMutation.data.data.skipped} skipped)
              </span>
            )}
          </p>
        </div>
      )}

      {/* Loading */}
      {deliveriesQuery.isLoading && (
        <div className="demo-panel animate-pulse" role="status" aria-label="Loading deliveries">
          <div className="mb-2 h-4 w-full rounded bg-[var(--line)]" />
          <div className="mb-2 h-4 w-full rounded bg-[var(--line)]" />
          <div className="h-4 w-2/3 rounded bg-[var(--line)]" />
          <span className="sr-only">Loading delivery records…</span>
        </div>
      )}

      {/* Error state */}
      {deliveriesQuery.isError && !deliveriesQuery.isLoading && (
        <div className="demo-alert demo-alert-danger" role="alert">
          <p className="m-0 text-sm font-semibold">Failed to load deliveries</p>
          <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
            {formatErrorMessage(deliveriesQuery.error)}
          </p>
          <button
            type="button"
            onClick={() => deliveriesQuery.refetch()}
            className="demo-button demo-button-secondary mt-2 text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {deliveriesQuery.isSuccess && records.length === 0 && (
        <div className="demo-panel text-center" role="status">
          <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
            {statusFilter
              ? `No deliveries with status "${statusFilter}".`
              : 'No delivery records yet. Send emails to see delivery progress here.'}
          </p>
        </div>
      )}

      {/* Table */}
      {records.length > 0 && (
        <div className="demo-table-shell">
          <table className="demo-table" aria-label="Email delivery records">
            <thead>
              <tr>
                <th scope="col">Recipient</th>
                <th scope="col">Kind</th>
                <th scope="col">Status</th>
                <th scope="col">Attempts</th>
                <th scope="col">Error</th>
                <th scope="col">Timestamp</th>
                {canSend && <th scope="col"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id}>
                  <td>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{record.recipientName}</span>
                      <span className="text-xs text-[var(--sea-ink-soft)]">{record.recipientEmail}</span>
                    </div>
                  </td>
                  <td>
                    <span className="demo-pill">{record.kind}</span>
                  </td>
                  <td>
                    <DeliveryStatusBadge status={record.status} />
                  </td>
                  <td className="text-sm">{record.attempts}</td>
                  <td className="max-w-[200px] truncate text-sm text-[var(--sea-ink-soft)]" title={record.errorSummary ?? ''}>
                    {record.errorSummary ?? '—'}
                  </td>
                  <td className="whitespace-nowrap text-sm text-[var(--sea-ink-soft)]">
                    {record.sentAt
                      ? new Date(record.sentAt).toLocaleString()
                      : record.updatedAt
                        ? new Date(record.updatedAt).toLocaleString()
                        : '—'}
                  </td>
                  {canSend && (
                    <td>
                      {record.status === DeliveryStatus.failed && (
                        <button
                          type="button"
                          onClick={() => handleResendOne(record.id)}
                          disabled={resendOneMutation.isPending}
                          className="demo-button text-xs"
                          aria-label={`Resend email to ${record.recipientName}`}
                          aria-busy={resendOneMutation.isPending && resendOneMutation.variables === record.id}
                        >
                          {resendOneMutation.isPending && resendOneMutation.variables === record.id ? (
                            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                          ) : (
                            'Resend'
                          )}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Bulk resend confirmation dialog */}
      <SendConfirmDialog
        open={bulkConfirmOpen}
        recipientCount={failedCount}
        kind={`resend failed ${kind}`}
        isPending={resendFailedMutation.isPending}
        onConfirm={handleBulkResend}
        onCancel={() => {
          if (!resendFailedMutation.isPending) setBulkConfirmOpen(false)
        }}
      />
    </section>
  )
}
