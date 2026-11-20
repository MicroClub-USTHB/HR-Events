import { z } from 'zod';

/**
 * Shapes the headcount of one event's people: the total, the count per person type and per workflow stage, and
 * how many of them have an unresolved identity mismatch.
 * @public
 */
export const EventPeopleSummarySchema = z.object({
    total: z.number().int().min(0),
    byType: z.array(
        z.object({ typeId: z.uuid(), count: z.number().int().min(0) }),
    ),
    byStage: z.array(
        z.object({
            workflowId: z.uuid(),
            stageId: z.uuid(),
            count: z.number().int().min(0),
        }),
    ),
    unresolvedMismatches: z.number().int().min(0),
});

/**
 * Event people summary as it appears on the wire.
 * @public
 */
export type EventPeopleSummaryDto = z.infer<typeof EventPeopleSummarySchema>;
