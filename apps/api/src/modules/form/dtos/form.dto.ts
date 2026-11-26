import { z } from 'zod';
import { FormFieldSchema } from '@modules/form/dtos/form.field.dto';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';

/**
 * Validates the serialized Form shape on the wire.
 * @public
 */
export const FormSchema = z.object({
    id: z.string().uuid(),
    eventId: z.string().uuid(),
    workflowId: z.string().uuid().nullable(),
    purpose: z.nativeEnum(EnumFormPurpose),
    name: z.string(),
    description: z.string().nullable(),
    slug: z.string(),
    status: z.nativeEnum(EnumFormStatus),
    webhookLinked: z.boolean(),
    webhookGoneAt: z.string().datetime().nullable(),
    archivedAt: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

/**
 * Form shape on the wire.
 * @public
 */
export type FormDto = z.infer<typeof FormSchema>;

/**
 * Validates the serialized Form shape with its fields (detail).
 * @public
 */
export const FormDetailSchema = FormSchema.extend({
    fields: z.array(FormFieldSchema),
});

/**
 * Form detail shape on the wire.
 * @public
 */
export type FormDetailDto = z.infer<typeof FormDetailSchema>;
