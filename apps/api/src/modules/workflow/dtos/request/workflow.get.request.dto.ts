import { z } from 'zod';

/**
 * Validates the route params for getting or deleting a workflow.
 * @public
 */
export const WorkflowGetRequestSchema = z.object({
    id: z.string().uuid(),
});

/**
 * Route params for getting or deleting a workflow.
 * @public
 */
export type WorkflowGetRequestDto = z.infer<typeof WorkflowGetRequestSchema>;
