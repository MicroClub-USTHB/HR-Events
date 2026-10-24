import { z } from 'zod';
import { PersonNameMaxLength } from '@modules/person/constants/person.constant';

/**
 * Validates the body for creating a person.
 * @public
 */
export const PersonCreateRequestSchema = z.object({
    name: z.string().trim().min(1).max(PersonNameMaxLength),
});

/**
 * Body for creating a person.
 * @public
 */
export type PersonCreateRequestDto = z.infer<typeof PersonCreateRequestSchema>;
