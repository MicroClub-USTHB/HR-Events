import { z } from 'zod'
import type { EventPerson, UpdatePersonInput } from '../types'

// Same limits as the API (apps/api person.constant.ts and DiscordSnowflakePattern), so most mistakes are
// caught before a request. Uniqueness of the email and the Discord ID is the API's check (51210, 51211).
export const PERSON_NAME_MAX = 120
export const PERSON_EMAIL_MAX = 254
export const PERSON_ORGANIZATION_MAX = 120
export const PERSON_PHONE_MAX = 32
export const DISCORD_ID_MAX = 20
const DISCORD_ID = /^\d{17,20}$/

// An optional field left blank is cleared (null).
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null)

export const personFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name.')
    .max(PERSON_NAME_MAX, `Keep the name under ${PERSON_NAME_MAX} characters.`),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Enter an email.')
    .pipe(
      z
        .email('Enter a valid email, such as name@example.com.')
        .max(
          PERSON_EMAIL_MAX,
          `Keep the email under ${PERSON_EMAIL_MAX} characters.`,
        ),
    ),
  discordId: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || DISCORD_ID.test(value),
      'A Discord ID is 17 to 20 digits.',
    )
    .transform((value) => value || null),
  organization: optionalText(
    PERSON_ORGANIZATION_MAX,
    `Keep the organization under ${PERSON_ORGANIZATION_MAX} characters.`,
  ),
  phone: optionalText(
    PERSON_PHONE_MAX,
    `Keep the phone number under ${PERSON_PHONE_MAX} characters.`,
  ),
})

export type PersonFormValues = z.input<typeof personFormSchema>
export type ParsedPersonForm = z.output<typeof personFormSchema>

/** The form's starting values: the person as it is, blanks for the empty optional fields. */
export function toPersonFormValues(person: EventPerson): PersonFormValues {
  return {
    name: person.name,
    email: person.email,
    discordId: person.discordId ?? '',
    organization: person.organization ?? '',
    phone: person.phone ?? '',
  }
}

/** An edit sends only what changed (see UpdatePersonInput). */
export function toPersonChanges(
  person: EventPerson,
  parsed: ParsedPersonForm,
): UpdatePersonInput {
  const changes: UpdatePersonInput = {}
  if (parsed.name !== person.name) {
    changes.name = parsed.name
  }
  if (parsed.email !== person.email) {
    changes.email = parsed.email
  }
  if (parsed.discordId !== person.discordId) {
    changes.discordId = parsed.discordId
  }
  if (parsed.organization !== person.organization) {
    changes.organization = parsed.organization
  }
  if (parsed.phone !== person.phone) {
    changes.phone = parsed.phone
  }
  return changes
}
