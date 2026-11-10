import { z } from 'zod';
import { WorkflowStageSchema } from '@modules/workflow/dtos/workflow.stage.dto';

/**
 * Validates the serialized Workflow shape with its stages.
 * @public
 */
export const WorkflowSchema = z.object({
    id: z.string().uuid(),
    eventId: z.string().uuid().nullable(),
    name: z.string(),
    personTypeId: z.string().uuid(),
    isDefault: z.boolean(),
    stages: z.array(WorkflowStageSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Serialized Workflow shape.
 * @public
 */
export type WorkflowDto = z.infer<typeof WorkflowSchema>;
