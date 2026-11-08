import { z } from 'zod';

/**
 * Validates the route params of one identity mismatch.
 * @public
 */
export const PersonIdentityMismatchGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params of one identity mismatch.
 * @public
 */
export type PersonIdentityMismatchGetRequestDto = z.infer<
    typeof PersonIdentityMismatchGetRequestSchema
>;
