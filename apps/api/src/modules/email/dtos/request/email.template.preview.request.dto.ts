import { z } from 'zod';
import { EmailTemplateSampleMaxLength } from '@modules/email/constants/email.constant';
import { EmailTemplateCreateRequestSchema } from '@modules/email/dtos/request/email.template.create.request.dto';

const SampleText = z.string().max(EmailTemplateSampleMaxLength);

/**
 * Validates the body for previewing unsaved template text; `eventId` fills the event variables from a real event.
 * @public
 */
export const EmailTemplatePreviewRequestSchema =
    EmailTemplateCreateRequestSchema.pick({
        kind: true,
        subject: true,
        body: true,
    }).extend({
        eventId: z.uuid().optional(),
        sample: z
            .object({
                name: SampleText.optional(),
                personType: SampleText.optional(),
                teamName: SampleText.optional(),
            })
            .optional(),
    });

/**
 * Body for previewing a template.
 * @public
 */
export type EmailTemplatePreviewRequestDto = z.infer<
    typeof EmailTemplatePreviewRequestSchema
>;
