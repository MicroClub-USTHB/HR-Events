import { z } from 'zod';

/**
 * Validates the ordered list of phase ids for a reorder.
 * @public
 */
export const EventPhaseReorderRequestSchema = z.object({
    phases: z.array(z.uuid()).min(1),
});

/**
 * Ordered phase ids for a reorder.
 * @public
 */
export type EventPhaseReorderRequestDto = z.infer<
    typeof EventPhaseReorderRequestSchema
>;
