import { z } from 'zod';

/**
 * Validates the route parameter that picks one email send.
 * @public
 */
export const EmailDeliveryGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route parameter that picks one email send.
 * @public
 */
export type EmailDeliveryGetRequestDto = z.infer<
    typeof EmailDeliveryGetRequestSchema
>;
