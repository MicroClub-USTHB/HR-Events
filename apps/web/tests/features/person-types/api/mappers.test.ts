import { describe, expect, it } from 'vitest'
import {
  toPersonType,
  toPersonTypeError,
} from '@/features/person-types/api/mappers'
import { ApiError } from '@/shared/types'
import {
  archivedTypeDto,
  juryTypeDto,
  staffTypeDto,
} from '../../../mocks/handlers'

describe('toPersonType', () => {
  it('keeps the wire fields and derives builtin and archived', () => {
    expect(toPersonType(juryTypeDto)).toEqual({
      id: juryTypeDto.id,
      name: 'jury',
      builtin: false,
      archived: false,
    })
    expect(toPersonType(staffTypeDto).builtin).toBe(true)
    expect(toPersonType(archivedTypeDto).archived).toBe(true)
  })
})

describe('toPersonTypeError', () => {
  const apiError = (status: number, body?: unknown) =>
    new ApiError(status, 'Request failed', body)

  it('puts a taken name under the name field', () => {
    expect(toPersonTypeError(apiError(409, { statusCode: 51201 }))).toEqual({
      message: 'A person type with this name already exists.',
      fields: { name: 'A person type with this name already exists.' },
    })
  })

  it('tells apart the 409 codes by statusCode', () => {
    expect(
      toPersonTypeError(apiError(409, { statusCode: 51202 })).message,
    ).toBe('Built-in types (staff, participant) cannot be changed.')
    expect(
      toPersonTypeError(apiError(409, { statusCode: 51203 })).message,
    ).toBe('An archived person type cannot be changed.')
  })

  it('names a missing type', () => {
    expect(
      toPersonTypeError(apiError(404, { statusCode: 51200 })).message,
    ).toBe('This person type no longer exists.')
  })

  it('attaches invalid-input errors (400) to their fields', () => {
    expect(
      toPersonTypeError(
        apiError(400, {
          statusCode: 400,
          errors: [
            { path: 'name', message: 'Too long' },
            { path: 'name', message: 'Second message' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Check the highlighted fields.',
      fields: { name: 'Too long' },
    })
  })

  it('explains network failures and missing permission', () => {
    expect(toPersonTypeError(apiError(0)).message).toBe(
      'The server cannot be reached. Check your connection, then retry.',
    )
    expect(toPersonTypeError(apiError(403)).message).toBe(
      'You do not have permission to do this.',
    )
  })

  it('falls back to a generic message', () => {
    expect(toPersonTypeError(apiError(500)).message).toBe(
      'Something went wrong. Try again.',
    )
    expect(toPersonTypeError(new Error('boom')).message).toBe(
      'Something went wrong. Try again.',
    )
  })
})
