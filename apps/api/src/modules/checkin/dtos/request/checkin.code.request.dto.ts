import { z } from 'zod';

/**
 * Validates the route params that address the event person whose current code is read.
 * @public
 */
export const CheckinCodeRequestSchema = z.object({
    eventPersonId: z.uuid(),
});

/**
 * Route params of a current-code request.
 * @public
 */
export type CheckinCodeRequestDto = z.infer<typeof CheckinCodeRequestSchema>;
