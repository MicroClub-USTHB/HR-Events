import { seedEmailTemplates } from '@migration/email-templates.util';
import { EmailTemplateRepository } from '@modules/email/repositories/email.template.repository';
import type { DatabaseService } from '@common/database/services/database.service';
import { findUnknownEmailVariables } from '@modules/email/utils/email.template.render.util';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('email templates seed', () => {
    it('seeds one valid shared default per kind', async () => {
        await withIsolatedDatabase(async database => {
            await seedEmailTemplates(database.client);

            const rows = await new EmailTemplateRepository(
                database as DatabaseService,
            ).findByScope(null);

            expect(rows.map(row => row.kind).sort()).toEqual([
                'accepted',
                'rejected',
                'waitlisted',
            ]);
            for (const row of rows) {
                expect(row.eventId).toBeNull();
                expect(row.personTypeId).toBeNull();
                expect(
                    findUnknownEmailVariables(
                        [row.subject, row.body],
                        row.kind,
                    ),
                ).toEqual([]);
            }
        });
    });

    it('is idempotent and keeps HR edits', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new EmailTemplateRepository(
                database as DatabaseService,
            );
            await seedEmailTemplates(database.client);
            const [first] = await repository.findByScope(null);
            await repository.updateById(first!.id, {
                subject: 'edited',
                body: 'edited',
                updatedBy: '9',
            });

            await seedEmailTemplates(database.client);

            const rows = await repository.findByScope(null);
            expect(rows).toHaveLength(3);
            expect(rows.find(row => row.id === first!.id)?.subject).toBe(
                'edited',
            );
        });
    });
});
