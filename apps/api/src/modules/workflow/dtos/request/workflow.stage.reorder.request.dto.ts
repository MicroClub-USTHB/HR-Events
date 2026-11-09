import { z } from 'zod';

/**
 * Validates the body for reordering workflow stages.
 * @public
 */
export const WorkflowStageReorderRequestSchema = z.object({
    stageIds: z.array(z.string().uuid()).min(1),
});

/**
 * Body for reordering workflow stages.
 * @public
 */
export type WorkflowStageReorderRequestDto = z.infer<
    typeof WorkflowStageReorderRequestSchema
>;
