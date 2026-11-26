import { z } from 'zod';

/**
 * Validates the route params that address the event person whose token is reissued.
 * @public
 */
export const CheckinReissueRequestSchema = z.object({
    eventPersonId: z.uuid(),
});

/**
 * Route params of a reissue request.
 * @public
 */
export type CheckinReissueRequestDto = z.infer<
    typeof CheckinReissueRequestSchema
>;
