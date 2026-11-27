import { z } from 'zod';

/**
 * Shapes a person linked to one event (type, workflow, stage, team) with
 * the person fields copied flat.
 * @public
 */
export const EventPersonSchema = z.object({
    eventPersonId: z.uuid(),
    personId: z.uuid(),
    eventId: z.uuid(),
    typeId: z.uuid(),
    workflowId: z.uuid(),
    stageId: z.uuid(),
    teamId: z.uuid().nullable(),
    teamTypedName: z.string().nullable(),
    sourceSubmissionId: z.uuid().nullable(),
    addedBy: z.string().nullable(),
    name: z.string(),
    email: z.email(),
    discordId: z.string().nullable(),
    organization: z.string().nullable(),
    phone: z.string().nullable(),
    hasUnresolvedMismatch: z.boolean(),
});

/**
 * Event person as it appears on the wire.
 * @public
 */
export type EventPersonDto = z.infer<typeof EventPersonSchema>;
