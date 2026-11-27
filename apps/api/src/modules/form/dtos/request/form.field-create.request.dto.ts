import { z } from 'zod';
import {
    FormFieldHelpTextMaxLength,
    FormFieldKeyMaxLength,
    FormFieldKeyPattern,
    FormFieldLabelMaxLength,
} from '@modules/form/constants/form.constant';
import { FormFieldSettingsSchema } from '@modules/form/dtos/form.field.settings.dto';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';

/**
 * Validates the body for creating a form field.
 * @public
 */
export const FormFieldCreateRequestSchema = z.object({
    formId: z.string().uuid(),
    key: z
        .string()
        .trim()
        .min(1)
        .max(FormFieldKeyMaxLength)
        .regex(
            FormFieldKeyPattern,
            'Invalid field key format (use lowercase letters, numbers, and underscores)',
        ),
    type: z.nativeEnum(EnumFormFieldType),
    label: z.string().trim().min(1).max(FormFieldLabelMaxLength),
    helpText: z.string().trim().max(FormFieldHelpTextMaxLength).nullish(),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1)).nullish(),
    settings: FormFieldSettingsSchema.nullish(),
});

/**
 * Body for creating a form field.
 * @public
 */
export type FormFieldCreateRequestDto = z.infer<
    typeof FormFieldCreateRequestSchema
>;
