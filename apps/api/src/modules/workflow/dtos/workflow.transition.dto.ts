import { z } from 'zod';

/**
 * Validates the serialized StageTransition shape.
 * @public
 */
export const StageTransitionSchema = z.object({
    id: z.string().uuid(),
    eventPersonId: z.string().uuid(),
    fromStageId: z.string().uuid().nullable(),
    toStageId: z.string().uuid(),
    actor: z.string(),
    reason: z.string().nullable(),
    createdAt: z.string(),
});

/**
 * Serialized StageTransition shape.
 * @public
 */
export type StageTransitionDto = z.infer<typeof StageTransitionSchema>;
