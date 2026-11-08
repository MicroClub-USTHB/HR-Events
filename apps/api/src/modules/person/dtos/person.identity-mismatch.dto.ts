import { z } from 'zod';
import { PersonMismatchSource } from '@modules/person/constants/person.constant';

const MismatchPersonSchema = z.object({
    personId: z.uuid(),
    eventPersonId: z.uuid().nullable(),
    name: z.string(),
    email: z.email(),
    discordId: z.string().nullable(),
    organization: z.string().nullable(),
});

/**
 * Shapes an identity mismatch with both persons side by side.
 * @public
 */
export const PersonIdentityMismatchSchema = z.object({
    id: z.uuid(),
    eventId: z.uuid().nullable(),
    source: z.enum(PersonMismatchSource).nullable(),
    firstSeenAt: z.iso.datetime(),
    lastSeenAt: z.iso.datetime(),
    resolvedAt: z.iso.datetime().nullable(),
    resolvedBy: z.string().nullable(),
    dismissed: z.boolean(),
    keptPerson: MismatchPersonSchema,
    otherPerson: MismatchPersonSchema,
});

/**
 * Identity mismatch as it appears on the wire.
 * @public
 */
export type PersonIdentityMismatchDto = z.infer<
    typeof PersonIdentityMismatchSchema
>;

/**
 * Shapes the answer of resolving an identity mismatch.
 * @public
 */
export const PersonIdentityMismatchResolvedSchema = z.object({
    id: z.uuid(),
    keptPersonId: z.uuid(),
    otherPersonId: z.uuid(),
    eventId: z.uuid().nullable(),
    resolvedAt: z.iso.datetime(),
    resolvedBy: z.string(),
    dismissed: z.boolean(),
});

/**
 * Resolved identity mismatch as it appears on the wire.
 * @public
 */
export type PersonIdentityMismatchResolvedDto = z.infer<
    typeof PersonIdentityMismatchResolvedSchema
>;
