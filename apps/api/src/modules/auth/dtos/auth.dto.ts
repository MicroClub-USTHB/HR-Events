import { z } from 'zod';
import type { IAuthMeResponse } from '@hr-event/contracts';

/**
 * Shapes the authenticated member profile and permissions on the wire.
 * @public
 */
export const AuthMeSchema = z.object({
    discordId: z.string(),
    displayName: z.string(),
    permissions: z.array(z.string()),
}) satisfies z.ZodType<IAuthMeResponse>;

/**
 * Authenticated member payload as it appears on the wire.
 * @public
 */
export type AuthMeDto = z.infer<typeof AuthMeSchema>;
