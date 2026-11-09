import { z } from 'zod';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';

/**
 * Validates the serialized WorkflowStage shape.
 * @public
 */
export const WorkflowStageSchema = z.object({
    id: z.string().uuid(),
    workflowId: z.string().uuid(),
    name: z.string(),
    kind: z.nativeEnum(EnumWorkflowStageKind),
    position: z.number(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Serialized WorkflowStage shape.
 * @public
 */
export type WorkflowStageDto = z.infer<typeof WorkflowStageSchema>;
