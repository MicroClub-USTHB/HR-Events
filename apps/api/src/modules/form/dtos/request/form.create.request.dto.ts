import { z } from 'zod';
import { FormNameMaxLength } from '@modules/form/constants/form.constant';

/**
 * Validates the body for creating a form.
 * @public
 */
export const FormCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(FormNameMaxLength),
});

/**
 * Body for creating a form.
 * @public
 */
export type FormCreateRequestDto = z.infer<typeof FormCreateRequestSchema>;
