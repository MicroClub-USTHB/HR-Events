import { z } from 'zod';
import { CheckinNameMaxLength } from '@modules/checkin/constants/checkin.constant';

/**
 * Validates the body for creating a checkin.
 * @public
 */
export const CheckinCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(CheckinNameMaxLength),
});

/**
 * Body for creating a checkin.
 * @public
 */
export type CheckinCreateRequestDto = z.infer<
    typeof CheckinCreateRequestSchema
>;
