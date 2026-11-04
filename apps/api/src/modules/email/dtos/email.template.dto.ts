import { z } from 'zod';
import { EMAIL_TEMPLATE_KINDS } from '@hr-event/contracts';

/**
 * Shapes an email template on the wire.
 * @public
 */
export const EmailTemplateSchema = z.object({
    id: z.uuid(),
    eventId: z.uuid().nullable(),
    personTypeId: z.uuid().nullable(),
    kind: z.enum(EMAIL_TEMPLATE_KINDS),
    subject: z.string(),
    body: z.string(),
    updatedBy: z.string(),
});

/**
 * Email template as it appears on the wire.
 * @public
 */
export type EmailTemplateDto = z.infer<typeof EmailTemplateSchema>;

/**
 * Shapes a rendered preview on the wire.
 * @public
 */
export const EmailTemplatePreviewSchema = z.object({
    subject: z.string(),
    body: z.string(),
});

/**
 * Rendered preview as it appears on the wire.
 * @public
 */
export type EmailTemplatePreviewDto = z.infer<
    typeof EmailTemplatePreviewSchema
>;
