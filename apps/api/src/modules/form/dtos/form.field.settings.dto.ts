import { z } from 'zod';
import type { IFormFieldSettings } from '@modules/form/interfaces/form.field.settings.interface';

/**
 * Validates the constraints of a field. Which keys fit which type is checked by the domain.
 * @public
 */
export const FormFieldSettingsSchema = z
    .object({
        min: z.union([z.number().finite(), z.iso.date()]).optional(),
        max: z.union([z.number().finite(), z.iso.date()]).optional(),
        integer: z.boolean().optional(),
        minLength: z.number().int().min(0).optional(),
        maxLength: z.number().int().min(1).optional(),
    })
    .strict() satisfies z.ZodType<IFormFieldSettings>;

/**
 * Constraints of a field.
 * @public
 */
export type FormFieldSettingsDto = z.infer<typeof FormFieldSettingsSchema>;
