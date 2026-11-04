import { z } from 'zod';
import { EmailTemplateCreateRequestSchema } from '@modules/email/dtos/request/email.template.create.request.dto';

/**
 * Validates the body for editing a template; scope and kind never change.
 * @public
 */
export const EmailTemplateUpdateRequestSchema =
    EmailTemplateCreateRequestSchema.pick({ subject: true, body: true });

/**
 * Body for editing a template.
 * @public
 */
export type EmailTemplateUpdateRequestDto = z.infer<
    typeof EmailTemplateUpdateRequestSchema
>;
