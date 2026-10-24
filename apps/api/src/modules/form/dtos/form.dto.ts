import { z } from 'zod';

/**
 * Shapes a form on the wire.
 * @public
 */
export const FormSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

/**
 * Form as it appears on the wire.
 * @public
 */
export type FormDto = z.infer<typeof FormSchema>;
