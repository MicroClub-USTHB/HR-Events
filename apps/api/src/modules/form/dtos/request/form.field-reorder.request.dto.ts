import { z } from 'zod';

/**
 * Validates the body for reordering form fields.
 * @public
 */
export const FormFieldReorderRequestSchema = z.object({
    fieldIds: z.array(z.string().uuid()),
});

/**
 * Body for reordering form fields.
 * @public
 */
export type FormFieldReorderRequestDto = z.infer<
    typeof FormFieldReorderRequestSchema
>;
