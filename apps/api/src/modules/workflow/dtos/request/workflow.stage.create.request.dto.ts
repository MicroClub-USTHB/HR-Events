import { z } from 'zod';
import {
    WorkflowStageNameMaxLength,
    WorkflowStageNameMinLength,
} from '@modules/workflow/constants/workflow.constant';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';

/**
 * Validates the body for creating a workflow stage.
 * @public
 */
export const WorkflowStageCreateRequestSchema = z.object({
    workflowId: z.string().uuid(),
    name: z
        .string()
        .trim()
        .min(WorkflowStageNameMinLength)
        .max(WorkflowStageNameMaxLength),
    kind: z.nativeEnum(EnumWorkflowStageKind),
    position: z.number().int().min(1).optional(),
});

/**
 * Body for creating a workflow stage.
 * @public
 */
export type WorkflowStageCreateRequestDto = z.infer<
    typeof WorkflowStageCreateRequestSchema
>;
