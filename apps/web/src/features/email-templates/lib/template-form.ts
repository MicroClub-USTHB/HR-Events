import { z } from 'zod'
import { BODY_MAX, SUBJECT_MAX } from './variables'

// Same rules as the API's create and update schemas; the API still decides.
export const templateTextSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, 'Write a subject.')
    .max(SUBJECT_MAX, `The subject can be at most ${SUBJECT_MAX} characters.`)
    .regex(/^[^\r\n]*$/, 'The subject must be one line.'),
  body: z
    .string()
    .trim()
    .min(1, 'Write the email.')
    .max(BODY_MAX, `The email can be at most ${BODY_MAX} characters.`),
})
