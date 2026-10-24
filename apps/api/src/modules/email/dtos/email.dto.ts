import { z } from 'zod';

/**
 * Shapes a email on the wire.
 * @public
 */
export const EmailSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Email as it appears on the wire.
 * @public
 */
export type EmailDto = z.infer<typeof EmailSchema>;
