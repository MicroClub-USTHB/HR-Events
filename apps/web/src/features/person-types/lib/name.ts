import { z } from 'zod'

// Same limit as the API (apps/api person.constant.ts PersonTypeNameMaxLength), so most mistakes are caught
// before a request. Uniqueness is the API's check (51201).
export const PERSON_TYPE_NAME_MAX = 120

export const personTypeNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a name.')
  .max(
    PERSON_TYPE_NAME_MAX,
    `Keep the name under ${PERSON_TYPE_NAME_MAX} characters.`,
  )
