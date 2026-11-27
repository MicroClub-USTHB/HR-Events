// Wire shapes of review decisions (spec S10): an append-only human decision
// that moves the event person along its workflow and, on acceptance, issues
// the QR token.

/**
 * The three moves a reviewer may record; the stage kinds share these names.
 * @public
 */
export type DecisionOutcome = 'accepted' | 'waitlisted' | 'rejected'

/**
 * Where a decision came from: a reviewer, or HR adding a person directly.
 * @public
 */
export type DecisionSource = 'review' | 'direct_add'

/**
 * Wire shape of a recorded review decision (append-only): camelCase, ISO-8601 strings.
 * @public
 */
export interface ReviewDecisionDto {
  decisionId: string
  eventId: string
  eventPersonId: string
  submissionId: string | null
  outcome: DecisionOutcome
  reason: string | null
  source: DecisionSource
  decidedBy: string
  decidedAt: string
}

/**
 * Response of `POST /v1/staff/review/decide` and of `add-directly`: the
 * decision plus the stage the event person now sits at.
 * @public
 */
export interface ReviewDecideResponseDto extends ReviewDecisionDto {
  stageId: string
}

/**
 * Body of `POST /v1/staff/review/decide`: exactly one of `eventPersonId` or
 * `submissionId` addresses the person under review.
 * @public
 */
export interface ReviewDecideRequestDto {
  eventPersonId?: string
  submissionId?: string
  outcome: DecisionOutcome
  reason?: string | null
  targetStageId?: string | null
}

/**
 * Body of `POST /v1/staff/review/decide-bulk`: one entry per person; each
 * item succeeds or fails on its own.
 * @public
 */
export interface ReviewDecideBulkRequestDto {
  items: ReviewDecideRequestDto[]
}

/**
 * Why one bulk item failed: the error-envelope fields the web words the
 * refusal from.
 * @public
 */
export interface ReviewBulkItemErrorDto {
  module: string
  statusCode: number
  statusCodeKey: string
  httpStatus: number
  message: string
}

/**
 * One result of a bulk decision, positional with the request items.
 * @public
 */
export interface ReviewBulkItemResultDto {
  ok: boolean
  decision?: ReviewDecideResponseDto
  error?: ReviewBulkItemErrorDto
}

/**
 * Response of `POST /v1/staff/review/decide-bulk`.
 * @public
 */
export interface ReviewBulkResultDto {
  results: ReviewBulkItemResultDto[]
}

/**
 * Body of `POST /v1/staff/review/add-directly`: HR puts a person on a
 * workflow without a form; the API records an accepted decision.
 * @public
 */
export interface ReviewAddDirectlyRequestDto {
  eventId: string
  workflowId: string
  name: string
  email: string
  discordId?: string | null
  organization?: string | null
  teamId?: string | null
  reason?: string | null
}

/**
 * `statusCode` in the error body of the review module (51700 block).
 * Raised by the API's review exceptions and read by the web to word the
 * refusal, so both use this one list.
 * @public
 */
export enum EnumReviewStatusCodeError {
  reasonRequired = 51700,
  ambiguousTarget = 51701,
}

/**
 * Body of `POST /v1/staff/review/reopen`: people sent back to review (the
 * workflow's review stage, else its intake stage). Decisions already made stay
 * in the history; the move is a stage transition with the actor and the reason.
 * @public
 */
export interface ReviewReopenRequestDto {
  items: { eventPersonId: string; reason?: string | null }[]
}

/**
 * One result of a reopen, positional with the request items.
 * @public
 */
export interface ReviewReopenItemResultDto {
  ok: boolean
  eventPersonId?: string
  stageId?: string
  error?: ReviewBulkItemErrorDto
}

/**
 * Response of `POST /v1/staff/review/reopen`.
 * @public
 */
export interface ReviewReopenResultDto {
  results: ReviewReopenItemResultDto[]
}
