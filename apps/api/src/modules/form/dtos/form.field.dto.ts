import { z } from 'zod';
import { FormFieldSettingsSchema } from '@modules/form/dtos/form.field.settings.dto';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';

/**
 * Validates the serialized FormField shape.
 * @public
 */
export const FormFieldSchema = z.object({
    id: z.string().uuid(),
    formId: z.string().uuid(),
    key: z.string(),
    type: z.nativeEnum(EnumFormFieldType),
    label: z.string(),
    helpText: z.string().nullable(),
    required: z.boolean(),
    options: z.array(z.string()).nullable(),
    settings: FormFieldSettingsSchema.nullable(),
    position: z.number().int(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Serialized FormField shape.
 * @public
 */
export type FormFieldDto = z.infer<typeof FormFieldSchema>;
