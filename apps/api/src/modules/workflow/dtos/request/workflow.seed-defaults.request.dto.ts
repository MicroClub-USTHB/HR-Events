import { z } from 'zod';

/**
 * Validates the body that copies the club default workflows into an event.
 * @public
 */
export const WorkflowSeedDefaultsRequestSchema = z.object({
    eventId: z.string().uuid(),
});

/**
 * Body that copies the club default workflows into an event.
 * @public
 */
export type WorkflowSeedDefaultsRequestDto = z.infer<
    typeof WorkflowSeedDefaultsRequestSchema
>;
