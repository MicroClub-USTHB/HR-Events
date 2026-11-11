import { z } from 'zod';

/**
 * Validates the param for getting, opening, closing or archiving a form by ID.
 * @public
 */
export const FormGetRequestSchema = z.object({
    id: z.string().uuid(),
});

/**
 * Param for getting, opening, closing or archiving a form by ID.
 * @public
 */
export type FormGetRequestDto = z.infer<typeof FormGetRequestSchema>;
