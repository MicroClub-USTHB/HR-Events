import { describe, expect, it } from 'vitest'
import type { IAuthMeResponse } from '@hr-event/contracts'
import { toCurrentUser } from '@/features/auth/api/mappers'
import { meDto } from '../../../mocks/handlers'

describe('auth mappers', () => {
  it('copies the identity and the permission list', () => {
    expect(toCurrentUser(meDto)).toEqual({
      discordId: '123456789012345678',
      displayName: 'Sara B.',
      permissions: [
        'events.create',
        'events.responses.read',
        'events.email.send',
      ],
    })
  })

  it('drops a permission name that is not one of the event permissions', () => {
    // Simulates an unexpected name in the response, which the contract type would otherwise forbid.
    const dto = {
      ...meDto,
      permissions: ['events.checkin', 'admin.everything'],
    } as unknown as IAuthMeResponse

    expect(toCurrentUser(dto).permissions).toEqual(['events.checkin'])
  })
})
