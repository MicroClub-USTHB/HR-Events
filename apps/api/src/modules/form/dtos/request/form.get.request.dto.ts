import { z } from 'zod';

/**
 * Validates the route params that address one form.
 * @public
 */
export const FormGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one form.
 * @public
 */
export type FormGetRequestDto = z.infer<typeof FormGetRequestSchema>;
