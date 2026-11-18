import { z } from 'zod';
import {
    FormDescriptionMaxLength,
    FormNameMaxLength,
    FormSlugMaxLength,
    FormSlugMinLength,
    FormSlugPattern,
} from '@modules/form/constants/form.constant';

/**
 * Validates the body for updating a form.
 * @public
 */
export const FormUpdateRequestSchema = z.object({
    name: z.string().trim().min(1).max(FormNameMaxLength).optional(),
    description: z
        .string()
        .trim()
        .max(FormDescriptionMaxLength)
        .nullable()
        .optional(),
    workflowId: z.string().uuid().nullable().optional(),
    slug: z
        .string()
        .trim()
        .min(FormSlugMinLength)
        .max(FormSlugMaxLength)
        .regex(
            FormSlugPattern,
            'Invalid slug format (use lowercase letters, numbers, and hyphens)',
        )
        .optional(),
});

/**
 * Body for updating a form.
 * @public
 */
export type FormUpdateRequestDto = z.infer<typeof FormUpdateRequestSchema>;
