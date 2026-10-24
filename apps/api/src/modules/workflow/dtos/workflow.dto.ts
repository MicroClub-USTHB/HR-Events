import { z } from 'zod';

/**
 * Shapes a workflow on the wire.
 * @public
 */
export const WorkflowSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Workflow as it appears on the wire.
 * @public
 */
export type WorkflowDto = z.infer<typeof WorkflowSchema>;
