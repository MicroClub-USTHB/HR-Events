import { z } from 'zod';
import {
    FormDescriptionMaxLength,
    FormNameMaxLength,
    FormSlugMaxLength,
    FormSlugMinLength,
    FormSlugPattern,
} from '@modules/form/constants/form.constant';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';

/**
 * Validates the body for creating a form.
 * @public
 */
export const FormCreateRequestSchema = z.object({
    eventId: z.string().uuid(),
    workflowId: z.string().uuid().nullish(),
    purpose: z.nativeEnum(EnumFormPurpose),
    name: z.string().trim().min(1).max(FormNameMaxLength),
    slug: z
        .string()
        .trim()
        .min(FormSlugMinLength)
        .max(FormSlugMaxLength)
        .regex(
            FormSlugPattern,
            'Invalid slug format (use lowercase letters, numbers, and hyphens)',
        ),
    description: z.string().trim().max(FormDescriptionMaxLength).nullish(),
});

/**
 * Body for creating a form.
 * @public
 */
export type FormCreateRequestDto = z.infer<typeof FormCreateRequestSchema>;
