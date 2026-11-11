import { z } from 'zod';

/**
 * Shapes the answer of a reissue: the fresh token, its issue time and its QR image.
 * @public
 */
export const CheckinReissueSchema = z.object({
    token: z.string(),
    issuedAt: z.iso.datetime(),
    qr: z.string(),
});

/**
 * Reissue answer as it appears on the wire.
 * @public
 */
export type CheckinReissueDto = z.infer<typeof CheckinReissueSchema>;
