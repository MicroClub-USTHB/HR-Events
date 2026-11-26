import { z } from 'zod';
import {
    FormSlugMaxLength,
    FormSlugPattern,
} from '@modules/form/constants/form.constant';

/**
 * Validates the param for getting a public form definition by slug.
 * @public
 */
export const FormPublicGetRequestSchema = z.object({
    slug: z.string().max(FormSlugMaxLength).regex(FormSlugPattern),
});

/**
 * Param for getting a public form definition by slug.
 * @public
 */
export type FormPublicGetRequestDto = z.infer<
    typeof FormPublicGetRequestSchema
>;
