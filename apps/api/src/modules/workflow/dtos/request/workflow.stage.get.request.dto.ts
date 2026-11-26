import { z } from 'zod';

/**
 * Validates the route params for getting, updating or deleting a workflow stage.
 * @public
 */
export const WorkflowStageGetRequestSchema = z.object({
    stageId: z.string().uuid(),
});

/**
 * Route params for getting, updating or deleting a workflow stage.
 * @public
 */
export type WorkflowStageGetRequestDto = z.infer<
    typeof WorkflowStageGetRequestSchema
>;
