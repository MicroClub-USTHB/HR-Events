import { z } from 'zod';
import { PersonTypeCreateRequestSchema } from '@modules/person/dtos/request/person.type.create.request.dto';

/**
 * Validates the body for renaming a person type.
 * @public
 */
export const PersonTypeUpdateRequestSchema = PersonTypeCreateRequestSchema.pick(
    {
        name: true,
    },
);

/**
 * Body for renaming a person type.
 * @public
 */
export type PersonTypeUpdateRequestDto = z.infer<
    typeof PersonTypeUpdateRequestSchema
>;
