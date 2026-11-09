import { z } from 'zod';

/**
 * Validates the route params for getting stage transition history.
 * @public
 */
export const WorkflowHistoryRequestSchema = z.object({
    eventPersonId: z.string().uuid(),
});

/**
 * Route params for getting stage transition history.
 * @public
 */
export type WorkflowHistoryRequestDto = z.infer<
    typeof WorkflowHistoryRequestSchema
>;
