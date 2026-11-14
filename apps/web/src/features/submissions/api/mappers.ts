import type { SubmissionStatusDto } from '@hr-event/contracts'
import type { OutboxQueueStatus } from '../types'

// Field by field. `lastError` stays out until the responses dashboard (issue #11) reads it.
export function toOutboxStatus(dto: SubmissionStatusDto): OutboxQueueStatus {
  return {
    formId: dto.formId,
    waitingCount: dto.waitingCount,
    webhookInactive: dto.webhookInactive,
  }
}
