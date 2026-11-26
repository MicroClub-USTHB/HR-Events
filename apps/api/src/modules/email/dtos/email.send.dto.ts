import { z } from 'zod';
import { EMAIL_SEND_STATUSES, EMAIL_TEMPLATE_KINDS } from '@hr-event/contracts';

/**
 * Shapes one email send on the wire.
 * @public
 */
export const EmailDeliverySchema = z.object({
    id: z.uuid(),
    eventId: z.uuid(),
    eventPersonId: z.uuid(),
    kind: z.enum(EMAIL_TEMPLATE_KINDS),
    status: z.enum(EMAIL_SEND_STATUSES),
    attempts: z.number().int(),
    recipientEmail: z.string(),
    recipientName: z.string(),
    errorSummary: z.string().nullable(),
    sentAt: z.iso.datetime().nullable(),
    createdBy: z.string(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});

/**
 * Email send as it appears on the wire.
 * @public
 */
export type EmailDeliveryDto = z.infer<typeof EmailDeliverySchema>;

/**
 * Shapes the outcome of queueing a send.
 * @public
 */
export const EmailSendResultSchema = z.object({
    queued: z.number().int(),
    alreadySent: z.number().int(),
    skippedStaff: z.number().int(),
});

/**
 * Queueing outcome as it appears on the wire.
 * @public
 */
export type EmailSendResultDto = z.infer<typeof EmailSendResultSchema>;

/**
 * Shapes the outcome of previewing a send.
 * @public
 */
export const EmailPreviewResultSchema = z.object({
    eligibleCount: z.number().int(),
    sampleSubject: z.string(),
    sampleHtml: z.string(),
});

/**
 * Preview outcome as it appears on the wire.
 * @public
 */
export type EmailPreviewResultDto = z.infer<typeof EmailPreviewResultSchema>;

/**
 * Shapes the outcome of resending failed sends.
 * @public
 */
export const EmailResendResultSchema = z.object({
    resent: z.number().int(),
    skipped: z.number().int(),
});

/**
 * Resend outcome as it appears on the wire.
 * @public
 */
export type EmailResendResultDto = z.infer<typeof EmailResendResultSchema>;
