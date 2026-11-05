import type { DatabaseService } from '@common/database/services/database.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { EnumTeamKind } from '@modules/team/enums/team.kind.enum';
import type { ITeamInsertData } from '@modules/team/interfaces/team.interface';
import { TeamRepository } from '@modules/team/repositories/team.repository';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const otherEventId = 'a7c3d1e2-9f40-4b6a-8b19-5c2e8f0a3d64';

function buildData(
    overrides: Partial<ITeamInsertData> = {},
): ITeamInsertData {
    return {
        eventId,
        name: 'Logistics',
        description: 'Rooms, food, badges',
        kind: EnumTeamKind.staff,
        ...overrides,
    };
}

function buildRepository(database: ITestDatabaseService): TeamRepository {
    return new TeamRepository(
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

describe('TeamRepository', () => {
    it('persists a created team so it can be fetched by id', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());

            expect(created.id).toHaveLength(36);
            expect(created.kind).toBe(EnumTeamKind.staff);
            expect(created.archivedAt).toBeNull();
            expect(created.createdAt).toBeInstanceOf(Date);

            const found = await repository.findOneById(created.id);
            expect(found).toEqual(created);
        });
    });

    it('rejects a second team with the same name in the same event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(buildData());

            const error = await repository
                .create(buildData())
                .catch(reason => reason);
            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('accepts the same name in another event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await repository.create(buildData());
            const second = await repository.create(
                buildData({ eventId: otherEventId }),
            );

            expect(second.eventId).toBe(otherEventId);
            expect(second.id).not.toBe(first.id);
        });
    });

    it('accepts the same name with another kind in the same event', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const staff = await repository.create(
                buildData({ kind: EnumTeamKind.staff }),
            );
            const participant = await repository.create(
                buildData({ name: 'Volunteers', kind: EnumTeamKind.participant }),
            );

            expect(staff.kind).toBe(EnumTeamKind.staff);
            expect(participant.kind).toBe(EnumTeamKind.participant);
        });
    });

    it('pages teams of one event ordered by creation date ascending', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            await repository.create(
                buildData({
                    name: 'first',
                    createdAt: new Date('2026-10-01T10:00:00.000Z'),
                }),
            );
            await repository.create(
                buildData({
                    name: 'second',
                    createdAt: new Date('2026-10-02T10:00:00.000Z'),
                }),
            );
            await repository.create(
                buildData({
                    name: 'other event',
                    eventId: otherEventId,
                    createdAt: new Date('2026-10-03T10:00:00.000Z'),
                }),
            );

            const page = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 10 }),
                { eventId },
            );
            expect(page.data.map(team => team.name)).toEqual(['first', 'second']);
            expect(page.total).toBe(2);
            expect(page.page).toBe(1);
        });
    });

    it('filters the list by kind when one is given', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            const staff = await repository.create(
                buildData({ kind: EnumTeamKind.staff }),
            );
            await repository.create(
                buildData({ name: 'Volunteers', kind: EnumTeamKind.participant }),
            );

            const page = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 10 }),
                { eventId, kind: EnumTeamKind.staff },
            );
            expect(page.data.map(team => team.id)).toEqual([staff.id]);
            expect(page.total).toBe(1);
        });
    });

    it('excludes archived teams from the list', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            const active = await repository.create(
                buildData({ name: 'upcoming' }),
            );
            const archived = await repository.create(
                buildData({ name: 'old team' }),
            );
            await repository.archiveById(archived.id);

            const page = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 10 }),
                { eventId },
            );
            expect(page.data.map(team => team.id)).toEqual([active.id]);
            expect(page.total).toBe(1);
        });
    });

    it('refuses to update an archived team through the archive guard', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());
            await repository.archiveById(created.id);

            expect(
                await repository.updateById(created.id, { name: 'renamed' }),
            ).toBeNull();
            expect(
                await repository.archiveById(created.id),
            ).toBeNull();
        });
    });

    it('keeps the stored description when an update does not send one', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());

            const updated = await repository.updateById(created.id, {
                name: 'renamed',
            });

            expect(updated).toMatchObject({
                name: 'renamed',
                description: 'Rooms, food, badges',
                archivedAt: null,
                updatedAt: expect.any(Date),
            });
        });
    });
});
