import { z } from 'zod';
import { WorkflowNameMaxLength } from '@modules/workflow/constants/workflow.constant';

/**
 * Validates the body for creating a workflow.
 * @public
 */
export const WorkflowCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(WorkflowNameMaxLength),
});

/**
 * Body for creating a workflow.
 * @public
 */
export type WorkflowCreateRequestDto = z.infer<
    typeof WorkflowCreateRequestSchema
>;
