import { z } from 'zod';

/**
 * Validates the query of an event's people summary.
 * @public
 */
export const EventPeopleSummaryRequestSchema = z.object({
    eventId: z.uuid(),
});

/**
 * Query of an event's people summary.
 * @public
 */
export type EventPeopleSummaryRequestDto = z.infer<
    typeof EventPeopleSummaryRequestSchema
>;
