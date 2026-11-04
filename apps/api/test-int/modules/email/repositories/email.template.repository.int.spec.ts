import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { EmailTemplateRepository } from '@modules/email/repositories/email.template.repository';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const EventA = crypto.randomUUID();
const EventB = crypto.randomUUID();
const TypeId = crypto.randomUUID();

function build(database: ITestDatabaseService): EmailTemplateRepository {
    return new EmailTemplateRepository(database as DatabaseService);
}

function data(
    eventId: string | null,
    personTypeId: string | null,
    kind: 'accepted' | 'rejected' = 'accepted',
) {
    return {
        eventId,
        personTypeId,
        kind,
        subject: `s ${eventId ?? 'default'} ${personTypeId ?? 'all'}`,
        body: 'b',
        updatedBy: '1',
    };
}

describe('EmailTemplateRepository', () => {
    it('creates, reads, updates and deletes a template', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const created = await repository.create(data(EventA, null));

            expect(await repository.findOneById(created.id)).toEqual(created);

            const updated = await repository.updateById(created.id, {
                subject: 'new',
                body: 'new body',
                updatedBy: '2',
            });
            expect(updated).toMatchObject({
                subject: 'new',
                body: 'new body',
                updatedBy: '2',
                eventId: EventA,
            });

            expect((await repository.deleteById(created.id))?.id).toBe(
                created.id,
            );
            expect(await repository.findOneById(created.id)).toBeNull();
            expect(await repository.deleteById(created.id)).toBeNull();
        });
    });

    it('refuses a second template for the same scope and kind, defaults included', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const isUnique = (error: unknown) =>
                new DatabaseUtil().isUniqueViolation(error);

            await repository.create(data(null, null));
            await database.client.execute('SAVEPOINT dup');
            const error = await repository
                .create(data(null, null))
                .catch((caught: unknown) => caught);
            expect(isUnique(error)).toBe(true);
            await database.client.execute('ROLLBACK TO SAVEPOINT dup');

            // another kind, another event, another type are all separate scopes
            await repository.create(data(null, null, 'rejected'));
            await repository.create(data(EventA, null));
            await repository.create(data(EventA, TypeId));
        });
    });

    it('refuses a kind outside the three', async () => {
        await withIsolatedDatabase(async database => {
            const error = await build(database)
                .create({ ...data(null, null), kind: 'other' as 'accepted' })
                .catch((caught: unknown) => caught);

            // 23514 = check_violation: the kind constraint fired, not some other failure.
            expect(error).toMatchObject({
                cause: {
                    code: '23514',
                    constraint: 'email_templates_kind_check',
                },
            });
        });
    });

    it('finds the candidates of one event, type and kind only', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const rows = {
                def: await repository.create(data(null, null)),
                defType: await repository.create(data(null, TypeId)),
                event: await repository.create(data(EventA, null)),
                eventType: await repository.create(data(EventA, TypeId)),
            };
            await repository.create(data(EventB, null));
            await repository.create(data(null, crypto.randomUUID()));
            await repository.create(data(null, null, 'rejected'));

            const ids = (
                await repository.findCandidates(EventA, TypeId, 'accepted')
            ).map(row => row.id);

            expect(ids.sort()).toEqual(
                Object.values(rows)
                    .map(row => row.id)
                    .sort(),
            );

            const noType = await repository.findCandidates(
                EventA,
                null,
                'accepted',
            );
            expect(noType.map(row => row.id).sort()).toEqual(
                [rows.def.id, rows.event.id].sort(),
            );
        });
    });

    it('lists the defaults, and the overrides of one event on request', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const def = await repository.create(data(null, null));
            const own = await repository.create(data(EventA, null));
            await repository.create(data(EventB, null));

            expect((await repository.findByScope(null)).map(r => r.id)).toEqual(
                [def.id],
            );
            expect(
                (await repository.findByScope(EventA)).map(r => r.id).sort(),
            ).toEqual([def.id, own.id].sort());
        });
    });
});
