import { z } from 'zod';

/**
 * Validates the query of the template list; `eventId` adds that event's overrides to the shared defaults.
 * @public
 */
export const EmailTemplateListRequestSchema = z.object({
    eventId: z.uuid().optional(),
});

/**
 * Query of the template list.
 * @public
 */
export type EmailTemplateListRequestDto = z.infer<
    typeof EmailTemplateListRequestSchema
>;
