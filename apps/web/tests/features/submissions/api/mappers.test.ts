import { describe, expect, it } from 'vitest'
import { toOutboxStatus } from '@/features/submissions/api/mappers'

describe('toOutboxStatus', () => {
  it('keeps the waiting count and the inactive-webhook flag', () => {
    expect(
      toOutboxStatus({
        formId: '5e0a1b2c-0000-4000-8000-000000000001',
        waitingCount: 4,
        lastError: 'MCID unavailable',
        webhookInactive: true,
        lastPulledAt: null,
      }),
    ).toEqual({
      formId: '5e0a1b2c-0000-4000-8000-000000000001',
      waitingCount: 4,
      webhookInactive: true,
    })
  })
})
