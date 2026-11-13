import { z } from 'zod';
import { EMAIL_TEMPLATE_KINDS } from '@hr-event/contracts';

/**
 * Validates the body of the email preview and send: one event, one workflow, one kind.
 * @public
 */
export const EmailSendRequestSchema = z.object({
    eventId: z.uuid(),
    workflowId: z.uuid(),
    kind: z.enum(EMAIL_TEMPLATE_KINDS),
});

/**
 * Body of the email preview and send.
 * @public
 */
export type EmailSendRequestDto = z.infer<typeof EmailSendRequestSchema>;
