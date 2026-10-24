import { z } from 'zod';
import { EmailNameMaxLength } from '@modules/email/constants/email.constant';

/**
 * Validates the body for creating a email.
 * @public
 */
export const EmailCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(EmailNameMaxLength),
});

/**
 * Body for creating a email.
 * @public
 */
export type EmailCreateRequestDto = z.infer<typeof EmailCreateRequestSchema>;
