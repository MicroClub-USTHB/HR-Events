import { z } from 'zod';

/**
 * Validates the route params reading one event person.
 * @public
 */
export const EventPersonGetRequestSchema = z.object({
    eventPersonId: z.uuid(),
});

/**
 * Route params reading one event person.
 * @public
 */
export type EventPersonGetRequestDto = z.infer<
    typeof EventPersonGetRequestSchema
>;
