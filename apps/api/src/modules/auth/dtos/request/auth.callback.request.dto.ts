import { z } from 'zod';

/**
 * Validates query parameters sent to the OAuth callback endpoint.
 * @public
 */
export const AuthCallbackRequestSchema = z.object({
    code: z.string().min(1, 'OAuth code is required'),
    state: z.string().min(1, 'OAuth state is required'),
});

/**
 * Inferred type from `AuthCallbackRequestSchema`.
 * @public
 */
export type AuthCallbackRequestDto = z.infer<typeof AuthCallbackRequestSchema>;
