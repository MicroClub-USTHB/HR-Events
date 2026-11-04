import { z } from 'zod';
import { EMAIL_TEMPLATE_KINDS } from '@hr-event/contracts';
import {
    EmailTemplateBodyMaxLength,
    EmailTemplateSubjectMaxLength,
} from '@modules/email/constants/email.constant';

/**
 * Validates the body for creating an email template; no `eventId` means a shared default.
 * @public
 */
export const EmailTemplateCreateRequestSchema = z.object({
    eventId: z
        .uuid()
        .nullish()
        .transform(value => value ?? null),
    personTypeId: z
        .uuid()
        .nullish()
        .transform(value => value ?? null),
    kind: z.enum(EMAIL_TEMPLATE_KINDS),
    subject: z.string().trim().min(1).max(EmailTemplateSubjectMaxLength),
    body: z.string().trim().min(1).max(EmailTemplateBodyMaxLength),
});

/**
 * Body for creating an email template.
 * @public
 */
export type EmailTemplateCreateRequestDto = z.infer<
    typeof EmailTemplateCreateRequestSchema
>;
