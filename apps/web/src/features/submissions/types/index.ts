// UI shapes of a form's registration pull and outbox (scope S8). The wire shapes live in
// @hr-event/contracts; the responses dashboard (issue #12) will extend this feature.
export interface SubmissionStatus {
  formId: string
  /** Registrations stored and not yet accepted by MCID. */
  waitingCount: number
  /** The last pull or outbox failure the API recorded, worded for HR; null once a pull succeeds. */
  lastError: string | null
  /** The MCID webhook answered 410: nothing can be sent until it works again. */
  webhookInactive: boolean
  /** Last successful pull (manual, scheduled or CSV import); null when never pulled. */
  lastPulledAt: Date | null
}

/** What a manual pull or a CSV import brought in. */
export interface SubmissionPullResult {
  formId: string
  newSubmissions: number
  skipped: number
  unlinked: number
  lastPulledAt: Date
}

/** A pull or import failure already worded for HR. */
export interface SubmissionActionError {
  message: string
}
