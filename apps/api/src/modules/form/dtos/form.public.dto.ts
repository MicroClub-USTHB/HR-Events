import { z } from 'zod';
import { FormFieldSettingsSchema } from '@modules/form/dtos/form.field.settings.dto';
import { EnumFormFieldType } from '@modules/form/enums/form.field-type.enum';

/**
 * Validates a single public form field exposed to participants.
 * @public
 */
export const PublicFormFieldSchema = z.object({
    id: z.string().uuid(),
    key: z.string(),
    type: z.nativeEnum(EnumFormFieldType),
    label: z.string(),
    helpText: z.string().nullable(),
    required: z.boolean(),
    options: z.array(z.string()).nullable(),
    settings: FormFieldSettingsSchema.nullable(),
    position: z.number().int(),
});

/**
 * Single public form field shape.
 * @public
 */
export type PublicFormFieldDto = z.infer<typeof PublicFormFieldSchema>;

/**
 * Validates the public form definition served to participants.
 * @public
 */
export const PublicFormSchema = z.object({
    id: z.string().uuid(),
    name: z.string(),
    description: z.string().nullable(),
    slug: z.string(),
    fields: z.array(PublicFormFieldSchema),
});

/**
 * Public form definition shape on the wire.
 * @public
 */
export type PublicFormDto = z.infer<typeof PublicFormSchema>;
