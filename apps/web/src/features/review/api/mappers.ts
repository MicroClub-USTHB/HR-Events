import { z } from 'zod'
import { EnumReviewStatusCodeError } from '@hr-event/contracts'
import type {
  EventPersonDto,
  ReviewBulkResultDto,
  ReviewDecideBulkRequestDto,
  ReviewDecisionDto,
  SubmissionDetailAnswerDto,
} from '@hr-event/contracts'
import { ApiError } from '@/shared/types'
import type {
  BulkDecisionSummary,
  ReviewDecision,
  ReviewError,
  ReviewQueueItem,
  SubmissionAnswer,
} from '../types'

export function toReviewDecision(dto: ReviewDecisionDto): ReviewDecision {
  return {
    id: dto.decisionId,
    eventId: dto.eventId,
    eventPersonId: dto.eventPersonId,
    submissionId: dto.submissionId,
    outcome: dto.outcome,
    reason: dto.reason,
    source: dto.source,
    decidedBy: dto.decidedBy,
    decidedAt: new Date(dto.decidedAt),
  }
}

export function toReviewQueueItem(dto: EventPersonDto): ReviewQueueItem {
  return {
    id: dto.eventPersonId,
    personId: dto.personId,
    eventId: dto.eventId,
    typeId: dto.typeId,
    workflowId: dto.workflowId,
    stageId: dto.stageId,
    teamId: dto.teamId,
    sourceSubmissionId: dto.sourceSubmissionId,
    name: dto.name,
    email: dto.email,
    discordId: dto.discordId,
    organization: dto.organization,
    phone: dto.phone,
    hasUnresolvedMismatch: dto.hasUnresolvedMismatch,
  }
}

export function toSubmissionAnswer(
  dto: SubmissionDetailAnswerDto,
): SubmissionAnswer {
  return { id: dto.id, label: dto.label, value: formatAnswerValue(dto.value) }
}

function formatAnswerValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '—'
  }
  if (Array.isArray(value)) {
    return value.map(String).join(', ')
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value)
  }
  return JSON.stringify(value)
}

const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
})

const REVIEW_ERRORS: Partial<
  Record<number, { message: string; field?: string }>
> = {
  [EnumReviewStatusCodeError.reasonRequired]: {
    message: 'A reason is required when rejecting a person.',
    field: 'reason',
  },
  [EnumReviewStatusCodeError.ambiguousTarget]: {
    message:
      'Multiple target stages exist for this outcome. Please select one.',
    field: 'targetStageId',
  },
}

const FALLBACK_ERROR = 'Something went wrong. Try again.'

export function toReviewError(error: unknown): ReviewError {
  if (!(error instanceof ApiError)) {
    return { message: FALLBACK_ERROR, fields: {} }
  }
  if (error.status === 0) {
    return {
      message:
        'The server cannot be reached. Check your connection, then retry.',
      fields: {},
    }
  }
  if (error.status === 403) {
    return {
      message: 'You do not have permission to do this.',
      fields: {},
    }
  }
  if (error.status === 503) {
    return {
      message:
        'The club directory cannot be reached right now. Try again in a moment.',
      fields: {},
    }
  }

  const body = errorBodySchema.safeParse(error.body)
  const statusCode = body.success ? body.data.statusCode : undefined
  const known = statusCode !== undefined ? REVIEW_ERRORS[statusCode] : undefined
  if (known) {
    return {
      message: known.message,
      fields: known.field ? { [known.field]: known.message } : {},
    }
  }

  if (error.status === 404) {
    return {
      message: 'The person, workflow, or stage no longer exists.',
      fields: {},
    }
  }
  if (error.status === 409) {
    return {
      message:
        'This action conflicts with the current state of the workflow or person.',
      fields: {},
    }
  }

  const fieldErrors = body.success ? (body.data.errors ?? []) : []
  if (
    (error.status === 400 || error.status === 422) &&
    fieldErrors.length > 0
  ) {
    const fields: Partial<Record<string, string>> = {}
    for (const { path, message } of fieldErrors) {
      fields[path] ??= message
    }
    return { message: 'Check the highlighted fields.', fields }
  }

  return { message: error.message || FALLBACK_ERROR, fields: {} }
}

export function toBulkSummary(
  request: ReviewDecideBulkRequestDto,
  response: ReviewBulkResultDto,
  namesById: Record<string, string> = {},
): BulkDecisionSummary {
  const items = response.results.map((res, index) => {
    const reqItem = request.items[index]
    const id =
      reqItem?.eventPersonId || reqItem?.submissionId || `item-${index}`
    const name = namesById[id] ?? id
    const outcome = reqItem?.outcome ?? 'accepted'

    let error: string | undefined
    if (!res.ok) {
      if (res.error?.statusCode === EnumReviewStatusCodeError.reasonRequired) {
        error = 'A reason is required when rejecting.'
      } else if (
        res.error?.statusCode === EnumReviewStatusCodeError.ambiguousTarget
      ) {
        error = 'Ambiguous target stage.'
      } else {
        error = res.error?.message || 'Decision failed.'
      }
    }

    return {
      id,
      name,
      ok: res.ok,
      outcome,
      error,
    }
  })

  const succeeded = items.filter((i) => i.ok).length
  const failed = items.filter((i) => !i.ok).length

  return {
    total: items.length,
    succeeded,
    failed,
    items,
  }
}
