import { describe, expect, it } from 'vitest'
import type { EventPerson } from '@/features/people'
import {
  personFormSchema,
  toPersonChanges,
  toPersonFormValues,
} from '@/features/people/lib/person-form'

const person: EventPerson = {
  id: 'ep-1',
  personId: 'p-1',
  eventId: 'e-1',
  typeId: 't-1',
  workflowId: 'w-1',
  stageId: 's-1',
  teamId: null,
  teamTypedName: null,
  sourceSubmissionId: null,
  name: 'Amina K.',
  email: 'amina@example.com',
  discordId: null,
  organization: 'Nexa',
  phone: null,
  hasUnresolvedMismatch: false,
}

describe('person form', () => {
  it('starts from the person, with blanks for the empty fields', () => {
    expect(toPersonFormValues(person)).toEqual({
      name: 'Amina K.',
      email: 'amina@example.com',
      discordId: '',
      organization: 'Nexa',
      phone: '',
    })
  })

  it('keeps only the changed fields, and clears an emptied one with null', () => {
    const parsed = personFormSchema.parse({
      ...toPersonFormValues(person),
      name: ' Amina Kaci ',
      organization: '   ',
    })

    expect(toPersonChanges(person, parsed)).toEqual({
      name: 'Amina Kaci',
      organization: null,
    })
  })

  it('accepts a 17 to 20 digit Discord ID only', () => {
    const values = toPersonFormValues(person)
    expect(
      personFormSchema.safeParse({ ...values, discordId: '12345678901234567' })
        .success,
    ).toBe(true)
    expect(
      personFormSchema.safeParse({ ...values, discordId: '1234567890123456' })
        .success,
    ).toBe(false)
    expect(
      personFormSchema.safeParse({ ...values, discordId: '12345678901234567a' })
        .success,
    ).toBe(false)
  })
})
