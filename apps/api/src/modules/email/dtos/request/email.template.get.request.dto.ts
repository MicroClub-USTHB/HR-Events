import { z } from 'zod';

/**
 * Validates the route params that address one email template.
 * @public
 */
export const EmailTemplateGetRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one email template.
 * @public
 */
export type EmailTemplateGetRequestDto = z.infer<
    typeof EmailTemplateGetRequestSchema
>;
