import { z } from 'zod'

const schema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:4000'),
  // Public form privacy wording (decision #9). Empty hides the notice: no text is invented in the bundle.
  VITE_PUBLIC_FORM_PRIVACY_NOTICE: z.string().trim().default(''),
})

export const env = schema.parse(import.meta.env)
