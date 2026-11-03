import { z } from 'zod';
import { PersonTypeNameMaxLength } from '@modules/person/constants/person.constant';

/**
 * Validates the body for creating a person type.
 * @public
 */
export const PersonTypeCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(PersonTypeNameMaxLength),
});

/**
 * Body for creating a person type.
 * @public
 */
export type PersonTypeCreateRequestDto = z.infer<
    typeof PersonTypeCreateRequestSchema
>;
