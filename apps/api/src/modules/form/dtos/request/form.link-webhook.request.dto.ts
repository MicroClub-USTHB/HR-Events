import { z } from 'zod';

/**
 * Validates the body for linking an MCID webhook manually (interim bridge).
 * @public
 */
export const FormLinkWebhookRequestSchema = z.object({
    webhookId: z.string().trim().min(1),
    signingSecret: z.string().trim().min(1),
});

/**
 * Body for linking an MCID webhook manually.
 * @public
 */
export type FormLinkWebhookRequestDto = z.infer<
    typeof FormLinkWebhookRequestSchema
>;
