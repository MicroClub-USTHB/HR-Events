import { z } from 'zod';
import { PaginationOffsetQuerySchema } from '@common/pagination/dtos/pagination.offset-query.dto';
import { EnumFormPurpose } from '@modules/form/enums/form.purpose.enum';
import { EnumFormStatus } from '@modules/form/enums/form.status.enum';

/**
 * Validates query params for listing event forms.
 * @public
 */
export const FormStaffListRequestSchema = PaginationOffsetQuerySchema.extend({
    eventId: z.string().uuid(),
    purpose: z.nativeEnum(EnumFormPurpose).optional(),
    status: z.nativeEnum(EnumFormStatus).optional(),
});

/**
 * Query params for listing event forms.
 * @public
 */
export type FormStaffListRequestDto = z.infer<
    typeof FormStaffListRequestSchema
>;
