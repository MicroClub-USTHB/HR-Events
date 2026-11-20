import { z } from 'zod';

/**
 * Shapes the current code of an event person: the token (typed at the door when a QR will not
 * scan), its issue time and its QR image. Only members with events.create may read it.
 * @public
 */
export const CheckinCodeSchema = z.object({
    token: z.string(),
    issuedAt: z.iso.datetime(),
    qr: z.string(),
});

/**
 * Current code as it appears on the wire.
 * @public
 */
export type CheckinCodeDto = z.infer<typeof CheckinCodeSchema>;
