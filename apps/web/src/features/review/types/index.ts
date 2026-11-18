import type {
  DecisionOutcome,
  DecisionSource,
  EnumReviewStatusCodeError,
  ReviewAddDirectlyRequestDto,
  ReviewBulkItemErrorDto,
  ReviewBulkItemResultDto,
  ReviewBulkResultDto,
  ReviewDecideBulkRequestDto,
  ReviewDecideRequestDto,
  ReviewDecideResponseDto,
  ReviewDecisionDto,
} from '@hr-event/contracts'

export type {
  DecisionOutcome,
  DecisionSource,
  EnumReviewStatusCodeError,
  ReviewAddDirectlyRequestDto,
  ReviewBulkItemErrorDto,
  ReviewBulkItemResultDto,
  ReviewBulkResultDto,
  ReviewDecideBulkRequestDto,
  ReviewDecideRequestDto,
  ReviewDecideResponseDto,
  ReviewDecisionDto,
}

// UI domain model for a recorded human decision.
export interface ReviewDecision {
  id: string
  eventId: string
  eventPersonId: string
  submissionId: string | null
  outcome: DecisionOutcome
  reason: string | null
  source: DecisionSource
  decidedBy: string
  decidedAt: Date
}

// UI domain model for a person waiting in the review queue.
export interface ReviewQueueItem {
  id: string
  personId: string
  eventId: string
  typeId: string
  workflowId: string
  stageId: string
  teamId: string | null
  sourceSubmissionId: string | null
  name: string
  email: string
  discordId: string | null
  organization: string | null
  phone: string | null
  hasUnresolvedMismatch: boolean
}

// A stage option for workflow picker. The route hands this over from workflows.
export interface ReviewStageOption {
  id: string
  name: string
  kind: string
  position: number
}

// A workflow option. The route hands this over from workflows.
export interface ReviewWorkflowOption {
  id: string
  name: string
  personTypeId?: string
  stages: ReviewStageOption[]
}

// A team option. The route hands this over from teams.
export interface ReviewTeamOption {
  id: string
  name: string
}

// Filters for listing the queue of people waiting for review.
export interface ReviewQueueFilters {
  page: number
  pageSize: number
  search?: string
  workflowId?: string
  stageId?: string
}

// Filters for listing the review decisions history.
export interface ReviewHistoryFilters {
  page: number
  pageSize: number
  eventPersonId?: string
}

// Formatted error for display.
export interface ReviewError {
  message: string
  fields: Partial<Record<string, string>>
}

// One outcome in a bulk decision summary.
export interface BulkItemResult {
  id: string
  name: string
  ok: boolean
  outcome: DecisionOutcome
  error?: string
}

// Complete summary of a bulk decision request.
export interface BulkDecisionSummary {
  total: number
  succeeded: number
  failed: number
  items: BulkItemResult[]
}

// Form input for directly adding an admitted person.
export interface AddPersonDirectlyInput {
  workflowId: string
  name: string
  email: string
  discordId?: string
  organization?: string
  teamId?: string
  reason?: string
}
