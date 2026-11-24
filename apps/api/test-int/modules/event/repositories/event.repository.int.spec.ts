import { eq } from 'drizzle-orm';
import type { DatabaseService } from '@common/database/services/database.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { EventCreateRequestDto } from '@modules/event/dtos/request/event.create.request.dto';
import { EnumEventMultiaiOutboxStatus } from '@modules/event/enums/event.multiai-outbox-status.enum';
import { EventRepository } from '@modules/event/repositories/event.repository';
import { EventSearchUtil } from '@modules/event/utils/event.search.util';
import { eventPhaseTable } from '@modules/event/tables/event.phase.table';
import { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';
import { eventTable } from '@modules/event/tables/event.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

async function buildPhase(database: ITestDatabaseService): Promise<string> {
    const rows = await database.client
        .insert(eventPhaseTable)
        .values({ name: 'Ideation', position: 1 })
        .returning();

    return rows[0].id;
}

function buildDto(
    name: string,
    startsAt: string,
    phaseId: string,
): EventCreateRequestDto {
    const start = new Date(startsAt);
    return {
        name,
        startsAt: start,
        endsAt: new Date(start.getTime() + 2 * 60 * 60 * 1000),
        location: 'test room',
        description: '',
        phaseId,
    };
}

function buildRepository(database: ITestDatabaseService): EventRepository {
    return new EventRepository(
        database as DatabaseService,
        new PaginationService(),
        new EventSearchUtil(),
    );
}

describe('EventRepository', () => {
    it('persists a created event so it can be fetched by id', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const created = await repository.create(
                buildDto('launch party', '2026-03-01T10:00:00.000Z', phaseId),
                null,
            );

            expect(created.id).toHaveLength(36);
            expect(created.phaseId).toBe(phaseId);
            expect(created.createdAt).toBeInstanceOf(Date);

            const found = await repository.findOneById(created.id);
            expect(found).toEqual(created);
        });
    });

    it('queues the event for MultiAi in the same transaction as the insert', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const created = await repository.create(
                buildDto('queued', '2026-03-01T10:00:00.000Z', phaseId),
                null,
            );

            const rows = await database.client
                .select()
                .from(eventMultiaiOutboxTable)
                .where(eq(eventMultiaiOutboxTable.eventId, created.id));
            expect(rows).toHaveLength(1);
            expect(rows[0]?.status).toBe('pending');
        });
    });

    it('leaves no event and no outbox row when the create fails', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const missingPhase = '7c1f1a0e-0000-4000-8000-000000000000';

            await expect(
                repository.create(
                    buildDto('bad', '2026-03-01T10:00:00.000Z', missingPhase),
                    null,
                ),
            ).rejects.toThrow();
        });
        await withIsolatedDatabase(async database => {
            expect(
                await database.client.select().from(eventMultiaiOutboxTable),
            ).toHaveLength(0);
        });
    });

    it('stores a null phase when the event is created without one', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const { phaseId: _omitted, ...withoutPhase } = buildDto(
                'no phase yet',
                '2026-03-01T10:00:00.000Z',
                '',
            );
            const created = await repository.create(withoutPhase, null);

            expect(created.phaseId).toBeNull();
            expect(
                (await repository.findOneById(created.id))?.phaseId,
            ).toBeNull();
        });
    });

    it('returns null when the event does not exist', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            expect(
                await repository.findOneById(crypto.randomUUID()),
            ).toBeNull();
        });
    });

    it('pages events ordered by start date descending', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            await repository.create(
                buildDto('first', '2026-03-01T10:00:00.000Z', phaseId),
                null,
            );
            await repository.create(
                buildDto('second', '2026-03-02T10:00:00.000Z', phaseId),
                null,
            );
            await repository.create(
                buildDto('third', '2026-03-03T10:00:00.000Z', phaseId),
                null,
            );

            const pageOne = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 2 }),
                { includeArchived: false },
            );
            expect(pageOne.data.map(event => event.name)).toEqual([
                'third',
                'second',
            ]);
            expect(pageOne.total).toBe(3);
            expect(pageOne.page).toBe(1);
            expect(pageOne.pageSize).toBe(2);

            const pageTwo = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 2, pageSize: 2 }),
                { includeArchived: false },
            );
            expect(pageTwo.data.map(event => event.name)).toEqual(['first']);
            expect(pageTwo.total).toBe(3);
        });
    });

    it('excludes archived events unless includeArchived is set', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            const active = await repository.create(
                buildDto('upcoming', '2026-03-10T10:00:00.000Z', phaseId),
                null,
            );
            const archived = await repository.create(
                buildDto('last year', '2026-03-05T10:00:00.000Z', phaseId),
                null,
            );
            await database.client
                .update(eventTable)
                .set({ archivedAt: new Date('2026-06-01T00:00:00.000Z') })
                .where(eq(eventTable.id, archived.id));

            const visible = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 10 }),
                { includeArchived: false },
            );
            expect(visible.data.map(event => event.id)).toEqual([active.id]);
            expect(visible.total).toBe(1);

            const all = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 10 }),
                { includeArchived: true },
            );
            expect(all.data.map(event => event.id)).toEqual([
                active.id,
                archived.id,
            ]);
            expect(all.total).toBe(2);
        });
    });

    it('matches a percent sign in the search literally', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            await repository.create(
                buildDto('100% milestone', '2026-03-01T10:00:00.000Z', phaseId),
                null,
            );
            await repository.create(
                buildDto('100 milestone', '2026-03-02T10:00:00.000Z', phaseId),
                null,
            );

            const page = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 10 }),
                { includeArchived: false, search: '%' },
            );
            expect(page.data.map(event => event.name)).toEqual([
                '100% milestone',
            ]);
            expect(page.total).toBe(1);
        });
    });

    it('keeps the stored description when an update does not send one', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const created = await repository.create(
                {
                    ...buildDto(
                        'launch party',
                        '2026-03-01T10:00:00.000Z',
                        phaseId,
                    ),
                    description: 'original story',
                },
                null,
            );

            const updated = await repository.updateById(created.id, {
                name: 'renamed',
            });

            expect(updated).toMatchObject({
                name: 'renamed',
                description: 'original story',
            });
        });
    });

    it('re-queues the event for MultiAi in the same transaction as updateById', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const created = await repository.create(
                buildDto('launch party', '2026-03-01T10:00:00.000Z', phaseId),
                null,
            );

            // Mark outbox row as sent with attempts=1
            await database.client
                .update(eventMultiaiOutboxTable)
                .set({
                    status: EnumEventMultiaiOutboxStatus.sent,
                    attempts: 1,
                    sentAt: new Date(),
                    lastError: null,
                })
                .where(eq(eventMultiaiOutboxTable.eventId, created.id));

            const updated = await repository.updateById(created.id, {
                name: 'launch party v2',
            });
            expect(updated?.name).toBe('launch party v2');

            const rows = await database.client
                .select()
                .from(eventMultiaiOutboxTable)
                .where(eq(eventMultiaiOutboxTable.eventId, created.id));

            expect(rows).toHaveLength(1);
            expect(rows[0]?.status).toBe('pending');
            expect(rows[0]?.attempts).toBe(0);
            expect(rows[0]?.sentAt).toBeNull();
        });
    });

    it('returns null and does not enqueue outbox when updateById targets non-existent event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const result = await repository.updateById(crypto.randomUUID(), {
                name: 'does not exist',
            });
            expect(result).toBeNull();

            const rows = await database.client
                .select()
                .from(eventMultiaiOutboxTable);
            expect(rows).toHaveLength(0);
        });
    });

    it('re-queues the event for MultiAi in the same transaction as archiveById', async () => {
        await withIsolatedDatabase(async database => {
            const phaseId = await buildPhase(database);
            const repository = buildRepository(database);
            const created = await repository.create(
                buildDto('to archive', '2026-03-01T10:00:00.000Z', phaseId),
                null,
            );

            // Mark outbox row as sent
            await database.client
                .update(eventMultiaiOutboxTable)
                .set({
                    status: EnumEventMultiaiOutboxStatus.sent,
                    attempts: 1,
                    sentAt: new Date(),
                })
                .where(eq(eventMultiaiOutboxTable.eventId, created.id));

            const archived = await repository.archiveById(created.id);
            expect(archived).not.toBeNull();
            expect(archived?.archivedAt).toBeInstanceOf(Date);

            const rows = await database.client
                .select()
                .from(eventMultiaiOutboxTable)
                .where(eq(eventMultiaiOutboxTable.eventId, created.id));

            expect(rows).toHaveLength(1);
            expect(rows[0]?.status).toBe('pending');
            expect(rows[0]?.attempts).toBe(0);
            expect(rows[0]?.sentAt).toBeNull();

            // Archiving again returns null and does not change state
            const secondArchive = await repository.archiveById(created.id);
            expect(secondArchive).toBeNull();
        });
    });

    it('returns null when archiveById targets non-existent event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            expect(await repository.archiveById(crypto.randomUUID())).toBeNull();
        });
    });
});
