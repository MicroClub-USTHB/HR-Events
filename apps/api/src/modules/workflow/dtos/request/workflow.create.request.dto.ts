import { z } from 'zod';
import {
    WorkflowNameMaxLength,
    WorkflowNameMinLength,
} from '@modules/workflow/constants/workflow.constant';

/**
 * Validates the body for creating a workflow.
 * @public
 */
export const WorkflowCreateRequestSchema = z.object({
    eventId: z.string().uuid().nullable().optional(),
    name: z
        .string()
        .trim()
        .min(WorkflowNameMinLength)
        .max(WorkflowNameMaxLength),
    personTypeId: z.string().uuid(),
    fromWorkflowId: z.string().uuid().nullable().optional(),
    isDefault: z.boolean().optional(),
});

/**
 * Body for creating a workflow.
 * @public
 */
export type WorkflowCreateRequestDto = z.infer<
    typeof WorkflowCreateRequestSchema
>;
