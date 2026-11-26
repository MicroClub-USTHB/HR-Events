import { z } from 'zod';
import { EMAIL_TEMPLATE_KINDS } from '@hr-event/contracts';

/**
 * Validates the body of resending every failed send of an event and kind.
 * @public
 */
export const EmailResendFailedRequestSchema = z.object({
    eventId: z.uuid(),
    kind: z.enum(EMAIL_TEMPLATE_KINDS),
});

/**
 * Body of resending every failed send of an event and kind.
 * @public
 */
export type EmailResendFailedRequestDto = z.infer<
    typeof EmailResendFailedRequestSchema
>;
