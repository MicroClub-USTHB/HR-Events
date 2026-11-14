// UI shapes of a form's registration outbox (scope S8). The wire shape (SubmissionStatusDto) lives in
// @hr-event/contracts; the responses dashboard (issue #11) will extend this feature.
export interface OutboxQueueStatus {
  formId: string
  /** Registrations stored and not yet accepted by MCID. */
  waitingCount: number
  /** The MCID webhook answered 410: nothing can be sent until it works again. */
  webhookInactive: boolean
}
