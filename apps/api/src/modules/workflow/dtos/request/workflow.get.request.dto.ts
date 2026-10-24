import { z } from 'zod';

/**
 * Validates the route params that address one workflow.
 * @public
 */
export const WorkflowGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one workflow.
 * @public
 */
export type WorkflowGetRequestDto = z.infer<typeof WorkflowGetRequestSchema>;
