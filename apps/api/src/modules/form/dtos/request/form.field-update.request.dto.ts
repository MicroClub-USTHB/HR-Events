import { z } from 'zod';
import {
    FormFieldHelpTextMaxLength,
    FormFieldLabelMaxLength,
} from '@modules/form/constants/form.constant';
import { FormFieldSettingsSchema } from '@modules/form/dtos/form.field.settings.dto';

/**
 * Validates the body for updating a form field.
 * @public
 */
export const FormFieldUpdateRequestSchema = z.object({
    label: z.string().trim().min(1).max(FormFieldLabelMaxLength).optional(),
    helpText: z
        .string()
        .trim()
        .max(FormFieldHelpTextMaxLength)
        .nullable()
        .optional(),
    required: z.boolean().optional(),
    options: z.array(z.string().trim().min(1)).nullable().optional(),
    settings: FormFieldSettingsSchema.nullable().optional(),
});

/**
 * Body for updating a form field.
 * @public
 */
export type FormFieldUpdateRequestDto = z.infer<
    typeof FormFieldUpdateRequestSchema
>;
