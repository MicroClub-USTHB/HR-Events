import { z } from 'zod';

/**
 * Validates the body for provisioning an event from a layout template.
 * @public
 */
export const DiscordProvisionRequestSchema = z.object({
    layoutTemplateId: z.uuid(),
});

/**
 * Body for provisioning an event from a layout template.
 * @public
 */
export type DiscordProvisionRequestDto = z.infer<
    typeof DiscordProvisionRequestSchema
>;
