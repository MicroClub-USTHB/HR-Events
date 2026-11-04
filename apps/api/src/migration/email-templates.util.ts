import type { IDatabaseClient } from '@common/database/interfaces/database.interface';
import { emailTemplateTable } from '@modules/email/tables/email.template.table';

const SeedUpdatedBy = 'system';

const EmailTemplateSeedRows = [
    {
        kind: 'accepted',
        subject: 'You are in: {{eventName}}',
        body: 'Hi {{name}},\n\nYou are accepted to {{eventName}} on {{eventDate}} at {{eventLocation}}.\nShow this QR code at the entrance:\n{{qrCode}}\n\nSee you there!',
    },
    {
        kind: 'waitlisted',
        subject: 'You are on the waitlist: {{eventName}}',
        body: 'Hi {{name}},\n\nThank you for applying to {{eventName}}. All places are taken for now, so you are on the waitlist.\nWe will contact you if a place opens up.',
    },
    {
        kind: 'rejected',
        subject: 'About your application to {{eventName}}',
        body: 'Hi {{name}},\n\nThank you for applying to {{eventName}}. Unfortunately we cannot offer you a place this time.\nWe hope to see you at a future event.',
    },
] as const;

/** Inserts the shared default of each kind. Existing rows (possibly edited by HR) are left untouched. */
export async function seedEmailTemplates(
    database: IDatabaseClient,
): Promise<void> {
    await database
        .insert(emailTemplateTable)
        .values(
            EmailTemplateSeedRows.map(row => ({
                ...row,
                eventId: null,
                personTypeId: null,
                updatedBy: SeedUpdatedBy,
            })),
        )
        .onConflictDoNothing();
}
