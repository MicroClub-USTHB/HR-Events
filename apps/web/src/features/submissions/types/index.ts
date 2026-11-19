// UI shapes of a form's registration pull and outbox (scope S8) and of its responses (scope S9).
// The wire shapes live in @hr-event/contracts.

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

/** The person a submission was matched to; null while it is unlinked. */
export interface SubmissionPerson {
  id: string
  name: string
  email: string
  discordId: string | null
}

/** The event person a submission created or refreshed; null while it is unlinked. */
export interface SubmissionEventPerson {
  id: string
  stageName: string | null
  teamName: string | null
}

/** One row of a form's responses. */
export interface SubmissionListItem {
  id: string
  receivedAt: Date
  isCurrent: boolean
  /** The email and Discord ID MCID sent, kept when the submission matched no person. */
  submitterEmail: string | null
  submitterDiscordId: string | null
  person: SubmissionPerson | null
  eventPerson: SubmissionEventPerson | null
  /** Answer values keyed by field key (the table shows the first few fields). */
  preview: Record<string, unknown>
}

/** One answer of a submission, with the field it answers. */
export interface SubmissionAnswer {
  id: string
  fieldKey: string
  label: string
  type: string
  value: unknown
}

/** Another submission of the same person on the same form. */
export interface SubmissionHistoryItem {
  id: string
  receivedAt: Date
  isCurrent: boolean
}

/** One submission with every answer and the person's other submissions. */
export interface SubmissionDetail {
  id: string
  formId: string
  receivedAt: Date
  submitterEmail: string | null
  submitterDiscordId: string | null
  isCurrent: boolean
  /** Why the submission was not linked to a person (MCID email missing, for example). */
  unlinkedReason: string | null
  person: SubmissionPerson | null
  eventPerson:
    | (SubmissionEventPerson & {
        stageId: string | null
        teamId: string | null
      })
    | null
  answers: SubmissionAnswer[]
  /** Newest first, the open submission included. */
  history: SubmissionHistoryItem[]
}

/** The list state of a form's responses; it lives in the URL, owned by the route. */
export interface SubmissionFilters {
  page: number
  pageSize: number
  search?: string
  /** Current submissions only (the person's latest answer on the form). */
  current?: boolean
  /** true: linked to a person; false: unlinked. Undefined: both. */
  linked?: boolean
  stageId?: string
  teamId?: string
  /** A calendar day, `YYYY-MM-DD`. */
  dateFrom?: string
  /** A calendar day, `YYYY-MM-DD`. */
  dateTo?: string
}

/**
 * The query of GET /v1/staff/submission/list: one form, its filters and the page. Internal.
 * The date range is sent as ISO instants (the filters hold the calendar days HR picked).
 */
export interface SubmissionListParams extends Omit<
  SubmissionFilters,
  'dateFrom' | 'dateTo'
> {
  formId: string
  dateFrom?: string
  dateTo?: string
}

/** One form field shown as a column of the responses table; the route reads them from the form. */
export interface SubmissionColumn {
  key: string
  label: string
}

/** A team (or a stage) the filters offer; the route reads them from their own features. */
export interface SubmissionOption {
  id: string
  name: string
}

/** A failed call put into words for the responses screens. */
export interface SubmissionError {
  message: string
}
