import { z } from 'zod';
import { CheckinTokenMaxLength } from '@modules/checkin/constants/checkin.constant';

/**
 * Validates the body of a scan: the opaque token and the event it is scanned for.
 * @public
 */
export const CheckinScanRequestSchema = z.object({
    token: z.string().trim().min(1).max(CheckinTokenMaxLength),
    eventId: z.uuid(),
});

/**
 * Body of a scan request.
 * @public
 */
export type CheckinScanRequestDto = z.infer<typeof CheckinScanRequestSchema>;
