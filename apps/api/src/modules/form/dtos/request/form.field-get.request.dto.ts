import { z } from 'zod';

/**
 * Validates the param for getting or deleting a form field by ID.
 * @public
 */
export const FormFieldGetRequestSchema = z.object({
    fieldId: z.string().uuid(),
});

/**
 * Param for getting or deleting a form field by ID.
 * @public
 */
export type FormFieldGetRequestDto = z.infer<typeof FormFieldGetRequestSchema>;
