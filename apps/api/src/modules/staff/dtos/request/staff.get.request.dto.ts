import { z } from 'zod';

/**
 * Validates the route params that address one staff record.
 * @public
 */
export const StaffGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one staff record.
 * @public
 */
export type StaffGetRequestDto = z.infer<typeof StaffGetRequestSchema>;
