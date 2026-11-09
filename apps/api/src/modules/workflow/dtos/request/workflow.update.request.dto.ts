import { z } from 'zod';
import {
    WorkflowNameMaxLength,
    WorkflowNameMinLength,
} from '@modules/workflow/constants/workflow.constant';

/**
 * Validates the body for updating a workflow.
 * @public
 */
export const WorkflowUpdateRequestSchema = z.object({
    name: z
        .string()
        .trim()
        .min(WorkflowNameMinLength)
        .max(WorkflowNameMaxLength)
        .optional(),
    personTypeId: z.string().uuid().optional(),
    isDefault: z.boolean().optional(),
});

/**
 * Body for updating a workflow.
 * @public
 */
export type WorkflowUpdateRequestDto = z.infer<
    typeof WorkflowUpdateRequestSchema
>;
