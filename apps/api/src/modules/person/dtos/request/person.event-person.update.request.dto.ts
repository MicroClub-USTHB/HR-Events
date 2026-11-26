import { z } from 'zod';
import { DiscordSnowflakePattern } from '@modules/discord/constants/discord.constant';
import {
    PersonEmailMaxLength,
    PersonNameMaxLength,
    PersonOrganizationMaxLength,
    PersonPhoneMaxLength,
} from '@modules/person/constants/person.constant';

/**
 * Validates the body for editing the person behind one event person.
 * @public
 */
export const EventPersonUpdateRequestSchema = z.object({
    name: z.string().trim().min(1).max(PersonNameMaxLength).optional(),
    email: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.email().max(PersonEmailMaxLength))
        .optional(),
    organization: z
        .string()
        .trim()
        .min(1)
        .max(PersonOrganizationMaxLength)
        .nullable()
        .optional(),
    phone: z
        .string()
        .trim()
        .min(1)
        .max(PersonPhoneMaxLength)
        .nullable()
        .optional(),
    discordId: z.string().regex(DiscordSnowflakePattern).nullable().optional(),
});

/**
 * Body for editing the person behind one event person.
 * @public
 */
export type EventPersonUpdateRequestDto = z.infer<
    typeof EventPersonUpdateRequestSchema
>;
