import { z } from 'zod';

/**
 * Validates the query parameters for listing workflows.
 * @public
 */
export const WorkflowListRequestSchema = z.object({
    eventId: z.string().uuid().optional(),
});

/**
 * Query parameters for listing workflows.
 * @public
 */
export type WorkflowListRequestDto = z.infer<typeof WorkflowListRequestSchema>;
