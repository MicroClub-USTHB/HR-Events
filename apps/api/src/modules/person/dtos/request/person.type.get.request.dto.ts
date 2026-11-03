import { z } from 'zod';

/**
 * Validates the route params for reading one person type.
 * @public
 */
export const PersonTypeGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params for reading one person type.
 * @public
 */
export type PersonTypeGetRequestDto = z.infer<
    typeof PersonTypeGetRequestSchema
>;
