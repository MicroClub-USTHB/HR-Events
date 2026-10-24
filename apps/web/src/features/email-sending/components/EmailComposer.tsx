import { useState, useCallback, useMemo } from 'react'
import { useEmailPreview, useSendEmail, useEmailCapabilities } from '../api/email-queries'
import { EmailKind } from '../types'
import type { EmailPreviewRequest, EmailSendResult } from '../types'
import { ApiError } from '@/shared/types'
import EmailPreviewCard from './EmailPreviewCard'
import SendConfirmDialog from './SendConfirmDialog'
import SendResultBanner from './SendResultBanner'
import LogSenderWarning from './LogSenderWarning'
import DeliveryTable from './DeliveryTable'

// ─── Static data (referentially stable) ──────────────────────────────

const EMAIL_KINDS = [
  { value: EmailKind.accepted, label: 'Accepted' },
  { value: EmailKind.waitlisted, label: 'Waitlisted' },
  { value: EmailKind.rejected, label: 'Rejected' },
] as const

// ─── Stub data for event/workflow selection ──────────────────────────
// In a real implementation these come from TanStack Query hooks that hit
// the events and workflows endpoints. Since those features aren't part
// of Issue #31, we use representative stubs that will be replaced.

const STUB_EVENTS = [
  { id: 'event-1', name: 'DevFest 2026' },
  { id: 'event-2', name: 'Hack Day Q4' },
] as const

const STUB_WORKFLOWS = [
  { id: 'workflow-1', name: 'Main Application Flow' },
  { id: 'workflow-2', name: 'Speaker Review Flow' },
] as const

// ─── Helpers ─────────────────────────────────────────────────────────

function formatApiError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 400) return 'Invalid request. Please check your selections.'
    if (err.status === 401) return 'You must be logged in to perform this action.'
    if (err.status === 403) return 'You do not have permission to send emails.'
    if (err.status === 404) return 'The selected event or workflow was not found.'
    if (err.status === 409) {
      const body = err.body as Record<string, unknown> | undefined
      if (body?.message) return String(body.message)
      return 'No eligible recipients or the email template is missing.'
    }
    return `Error ${err.status}: ${err.message}`
  }
  return 'An unexpected error occurred.'
}

// ─── Component ───────────────────────────────────────────────────────

interface Props {
  /** Whether the current user has the events.email.send permission. */
  canSend: boolean
}

export default function EmailComposer({ canSend }: Props) {
  // ── Selection state ──────────────────────────────────────────────
  const [eventId, setEventId] = useState('')
  const [workflowId, setWorkflowId] = useState('')
  const [kind, setKind] = useState<EmailKind | ''>('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sendResult, setSendResult] = useState<EmailSendResult | null>(null)

  // ── Derived preview request (null = disabled) ────────────────────
  const previewReq = useMemo<EmailPreviewRequest | null>(() => {
    if (!eventId || !workflowId || !kind) return null
    return {
      eventId,
      workflowId,
      kind: kind as (typeof EmailKind)[keyof typeof EmailKind],
    }
  }, [eventId, workflowId, kind])

  // ── Queries & mutations ──────────────────────────────────────────
  const previewQuery = useEmailPreview(previewReq)
  const sendMutation = useSendEmail()
  const capabilitiesQuery = useEmailCapabilities()

  const isLogSender = capabilitiesQuery.data?.data?.realProvider === false

  // ── Handlers ─────────────────────────────────────────────────────

  const handleSelectionChange = useCallback(
    <T extends string>(setter: React.Dispatch<React.SetStateAction<T>>) => (
      e: React.ChangeEvent<HTMLSelectElement>,
    ) => {
      setter(e.target.value as T)
      // Clear previous send result when selection changes
      setSendResult(null)
      sendMutation.reset()
    },
    [sendMutation],
  )

  const handleSendClick = useCallback(() => {
    if (!previewReq || !previewQuery.data?.data || previewQuery.data.data.eligibleCount === 0) return
    setConfirmOpen(true)
  }, [previewReq, previewQuery.data])

  const handleConfirmSend = useCallback(() => {
    if (!previewReq || sendMutation.isPending) return
    sendMutation.mutate(
      {
        eventId: previewReq.eventId,
        workflowId: previewReq.workflowId,
        kind: previewReq.kind,
      },
      {
        onSuccess: (data) => {
          setSendResult(data.data)
          setConfirmOpen(false)
        },
        onError: () => {
          setConfirmOpen(false)
        },
      },
    )
  }, [previewReq, sendMutation])

  const canPressSend =
    canSend &&
    !!previewReq &&
    previewQuery.isSuccess &&
    (previewQuery.data?.data?.eligibleCount ?? 0) > 0 &&
    !sendMutation.isPending &&
    !previewQuery.isFetching

  // ── Permission denied ────────────────────────────────────────────
  if (!canSend) {
    return (
      <div className="demo-alert" role="alert">
        <p className="m-0 text-sm font-semibold">Permission required</p>
        <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
          You need the <code>events.email.send</code> permission to access email
          sending. Contact an administrator.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Log-sender warning */}
      <LogSenderWarning visible={isLogSender} />

      {/* Send result banner */}
      {sendResult && (
        <SendResultBanner
          result={sendResult}
          onDismiss={() => setSendResult(null)}
        />
      )}

      {/* Send error banner */}
      {sendMutation.isError && (
        <div className="demo-alert demo-alert-danger" role="alert">
          <p className="m-0 text-sm font-semibold">Send failed</p>
          <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
            {formatApiError(sendMutation.error)}
          </p>
        </div>
      )}

      {/* Composer form */}
      <div className="demo-panel">
        <p className="island-kicker mb-4">Compose & send</p>

        <div className="grid gap-4 sm:grid-cols-3">
          {/* Event selector */}
          <div>
            <label htmlFor="email-event-select" className="mb-1 block text-sm font-semibold text-[var(--sea-ink)]">
              Event
            </label>
            <select
              id="email-event-select"
              value={eventId}
              onChange={handleSelectionChange(setEventId)}
              className="demo-select w-full text-sm"
            >
              <option value="">Select an event…</option>
              {STUB_EVENTS.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          {/* Workflow selector */}
          <div>
            <label htmlFor="email-workflow-select" className="mb-1 block text-sm font-semibold text-[var(--sea-ink)]">
              Workflow
            </label>
            <select
              id="email-workflow-select"
              value={workflowId}
              onChange={handleSelectionChange(setWorkflowId)}
              className="demo-select w-full text-sm"
            >
              <option value="">Select a workflow…</option>
              {STUB_WORKFLOWS.map((wf) => (
                <option key={wf.id} value={wf.id}>
                  {wf.name}
                </option>
              ))}
            </select>
          </div>

          {/* Email kind selector */}
          <div>
            <label htmlFor="email-kind-select" className="mb-1 block text-sm font-semibold text-[var(--sea-ink)]">
              Email kind
            </label>
            <select
              id="email-kind-select"
              value={kind}
              onChange={handleSelectionChange(setKind)}
              className="demo-select w-full text-sm"
            >
              <option value="">Select kind…</option>
              {EMAIL_KINDS.map((ek) => (
                <option key={ek.value} value={ek.value}>
                  {ek.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Preview + Send */}
        {previewReq && (
          <div className="mt-6 space-y-4">
            <EmailPreviewCard
              preview={previewQuery.data?.data}
              isLoading={previewQuery.isLoading}
              isError={previewQuery.isError}
              errorMessage={previewQuery.error ? formatApiError(previewQuery.error) : undefined}
            />

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={handleSendClick}
                disabled={!canPressSend}
                className="demo-button"
                aria-busy={sendMutation.isPending}
              >
                {sendMutation.isPending ? (
                  <>
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                    Sending…
                  </>
                ) : (
                  'Send emails'
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delivery table */}
      {eventId && (
        <DeliveryTable eventId={eventId} kind={kind} canSend={canSend} />
      )}

      {/* Confirmation dialog */}
      <SendConfirmDialog
        open={confirmOpen}
        recipientCount={previewQuery.data?.data?.eligibleCount ?? 0}
        kind={kind}
        isPending={sendMutation.isPending}
        onConfirm={handleConfirmSend}
        onCancel={() => {
          if (!sendMutation.isPending) setConfirmOpen(false)
        }}
      />
    </div>
  )
}
