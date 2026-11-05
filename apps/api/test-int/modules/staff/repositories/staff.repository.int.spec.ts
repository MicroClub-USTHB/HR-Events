import type { DatabaseService } from '@common/database/services/database.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IStaffInsertData } from '@modules/staff/interfaces/staff.interface';
import { StaffRepository } from '@modules/staff/repositories/staff.repository';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const otherEventId = 'a7c3d1e2-9f40-4b6a-8b19-5c2e8f0a3d64';
const discordId = '412345678901234567';

function buildData(
    overrides: Partial<IStaffInsertData> = {},
): IStaffInsertData {
    return { eventId, discordId, department: 'Logistics', ...overrides };
}

function buildRepository(database: ITestDatabaseService): StaffRepository {
    return new StaffRepository(
        database as DatabaseService,
        new PaginationService(),
    );
}

function pgErrorCodeOf(error: unknown): string | undefined {
    let current: unknown = error;
    for (let depth = 0; depth < 3; depth++) {
        if (typeof current !== 'object' || current === null) {
            return undefined;
        }
        const code = (current as { code?: unknown }).code;
        if (typeof code === 'string') {
            return code;
        }
        current = (current as { cause?: unknown }).cause;
    }

    return undefined;
}

const firstPage = new PaginationService().offset({ page: 1, pageSize: 10 });

describe('StaffRepository', () => {
    it('persists a created record so it can be fetched by id', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());

            expect(created.department).toBe('Logistics');
            expect(created.archivedAt).toBeNull();
            await expect(repository.findOneById(created.id)).resolves.toEqual(
                created,
            );
        });
    });

    it('rejects the same member twice on one event with a unique violation', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(buildData());

            const error = await repository
                .create(buildData({ department: 'Design' }))
                .catch((caught: unknown) => caught);

            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('still rejects the same member on one event after the record is archived', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const staff = await repository.create(buildData());
            await repository.archiveById(staff.id);

            const error = await repository
                .create(buildData())
                .catch((caught: unknown) => caught);

            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('accepts the same member on another event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await repository.create(buildData());
            const second = await repository.create(
                buildData({ eventId: otherEventId }),
            );

            expect(second.id).not.toBe(first.id);
        });
    });

    it('lists only the records of the asked event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const mine = await repository.create(buildData());
            await repository.create(
                buildData({ eventId: otherEventId, discordId: '2'.repeat(18) }),
            );

            const page = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId },
            );

            expect(page.data.map(staff => staff.id)).toEqual([mine.id]);
            expect(page.total).toBe(1);
        });
    });

    it('returns an empty page for an event with no staff', async () => {
        await withIsolatedDatabase(async database => {
            const page = await buildRepository(
                database,
            ).findWithPaginationOffsetByStaff(firstPage, { eventId });

            expect(page.data).toEqual([]);
            expect(page.total).toBe(0);
        });
    });

    it('filters the list by department', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const logistics = await repository.create(buildData());
            await repository.create(
                buildData({ discordId: '2'.repeat(18), department: 'Design' }),
            );

            const page = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, department: 'Logistics' },
            );

            expect(page.data.map(staff => staff.id)).toEqual([logistics.id]);
            expect(page.total).toBe(1);
        });
    });

    it('searches the list by Discord ID', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const match = await repository.create(buildData());
            await repository.create(
                buildData({ discordId: '9'.repeat(18), department: 'Design' }),
            );

            const page = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId, search: '45678901' },
            );

            expect(page.data.map(staff => staff.id)).toEqual([match.id]);
        });
    });

    it('excludes archived records from the list', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const active = await repository.create(buildData());
            const archived = await repository.create(
                buildData({ discordId: '2'.repeat(18) }),
            );
            await repository.archiveById(archived.id);

            const page = await repository.findWithPaginationOffsetByStaff(
                firstPage,
                { eventId },
            );

            expect(page.data.map(staff => staff.id)).toEqual([active.id]);
        });
    });

    it('updates the department and refreshes updatedAt', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());

            const updated = await repository.updateById(created.id, {
                department: 'Design',
            });

            expect(updated?.department).toBe('Design');
            expect(updated?.discordId).toBe(discordId);
            expect(updated!.updatedAt.getTime()).toBeGreaterThanOrEqual(
                created.updatedAt.getTime(),
            );
        });
    });

    it('does not update or re-archive an archived record', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());
            const archived = await repository.archiveById(created.id);

            expect(archived?.archivedAt).toBeInstanceOf(Date);
            await expect(
                repository.updateById(created.id, { department: 'Design' }),
            ).resolves.toBeNull();
            await expect(
                repository.archiveById(created.id),
            ).resolves.toBeNull();
        });
    });
});
