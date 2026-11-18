import { EnumSubmissionStatusCodeError } from '@hr-event/contracts'
import type {
  SubmissionPullResponseDto,
  SubmissionStatusDto,
} from '@hr-event/contracts'
import { z } from 'zod'
import { ApiError } from '@/shared/types'
import type {
  SubmissionActionError,
  SubmissionPullResult,
  SubmissionStatus,
} from '../types'

// Field by field, so a new wire field never reaches the UI type unnoticed.
export function toSubmissionStatus(dto: SubmissionStatusDto): SubmissionStatus {
  return {
    formId: dto.formId,
    waitingCount: dto.waitingCount,
    lastError: toLastErrorText(dto.lastError),
    webhookInactive: dto.webhookInactive,
    lastPulledAt: dto.lastPulledAt === null ? null : new Date(dto.lastPulledAt),
  }
}

export function toPullResult(
  dto: SubmissionPullResponseDto,
): SubmissionPullResult {
  return {
    formId: dto.formId,
    newSubmissions: dto.newSubmissions,
    skipped: dto.skipped,
    unlinked: dto.unlinked,
    lastPulledAt: new Date(dto.lastPulledAt),
  }
}

// The API stores the exception name for a failure that never reached MCID; HR reads a sentence instead.
const LAST_ERROR_TEXT: Record<string, string> = {
  McidUnavailableException: 'Micro Club ID did not answer.',
  'MCID webhook 410 Gone':
    'Micro Club ID says this form’s webhook no longer exists. Link a working webhook, then pull again.',
}

/** The reason the API recorded for the last failure, worded for HR. */
export function toLastErrorText(lastError: string | null): string | null {
  if (lastError === null) {
    return null
  }
  return LAST_ERROR_TEXT[lastError] ?? lastError
}

const errorBodySchema = z.object({
  statusCode: z.number().optional(),
  message: z.string().optional(),
})

const ACTION_ERRORS: Partial<
  Record<number, { message: string; useApiMessage?: boolean }>
> = {
  [EnumSubmissionStatusCodeError.notFound]: {
    message: 'This form no longer exists.',
  },
  [EnumSubmissionStatusCodeError.formNotLinked]: {
    message:
      'This form has no linked MCID webhook. Link one in the form settings, then pull again.',
  },
  [EnumSubmissionStatusCodeError.pullAlreadyRunning]: {
    message: 'A pull is already running for this form. Wait for it to finish.',
  },
  [EnumSubmissionStatusCodeError.importCsvInvalid]: {
    message: 'The CSV file could not be imported.',
    // The API names the row and the problem (missing submission id, invalid date, no data rows).
    useApiMessage: true,
  },
}

// Every failure of a status card action, worded for HR. `fallback` covers an unexpected 4xx.
export function toSubmissionActionError(
  error: unknown,
  fallback: string,
): SubmissionActionError {
  if (!(error instanceof ApiError)) {
    return { message: fallback }
  }
  if (error.status === 0) {
    return {
      message:
        'The server cannot be reached. Check your connection, then try again.',
    }
  }
  if (error.status === 403) {
    return { message: 'You do not have permission to do this.' }
  }
  if (error.status === 404) {
    return { message: 'This form no longer exists.' }
  }
  // MCID's own 410 on a pull: the API marks the webhook gone and passes the status through.
  if (error.status === 410) {
    return { message: LAST_ERROR_TEXT['MCID webhook 410 Gone'] }
  }
  if (error.status === 503) {
    return {
      message:
        'Micro Club ID did not answer. The cursor was left unchanged, so try again in a moment.',
    }
  }

  const body = errorBodySchema.safeParse(error.body)
  const parsed = body.success ? body.data : {}
  const known =
    parsed.statusCode === undefined
      ? undefined
      : ACTION_ERRORS[parsed.statusCode]
  if (known) {
    const message =
      known.useApiMessage && parsed.message ? parsed.message : known.message
    return { message }
  }

  if (error.status >= 500) {
    return {
      message: 'The server did not answer. Try again in a moment.',
    }
  }
  return { message: fallback }
}
