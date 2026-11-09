import { z } from 'zod';
import {
    WorkflowStageNameMaxLength,
    WorkflowStageNameMinLength,
} from '@modules/workflow/constants/workflow.constant';
import { EnumWorkflowStageKind } from '@modules/workflow/enums/workflow.stage-kind.enum';

/**
 * Validates the body for updating a workflow stage.
 * @public
 */
export const WorkflowStageUpdateRequestSchema = z.object({
    name: z
        .string()
        .trim()
        .min(WorkflowStageNameMinLength)
        .max(WorkflowStageNameMaxLength)
        .optional(),
    kind: z.nativeEnum(EnumWorkflowStageKind).optional(),
});

/**
 * Body for updating a workflow stage.
 * @public
 */
export type WorkflowStageUpdateRequestDto = z.infer<
    typeof WorkflowStageUpdateRequestSchema
>;
