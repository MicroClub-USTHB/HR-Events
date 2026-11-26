import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

function buildRepository(database: ITestDatabaseService): PersonTypeRepository {
    return new PersonTypeRepository(
        database as DatabaseService,
        new PaginationService(),
    );
}

describe('PersonTypeRepository', () => {
    it('persists a created person type so it can be fetched by id', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create('Speaker');

            expect(created.id).toHaveLength(36);
            expect(created.name).toBe('Speaker');
            expect(created.position).toBe(1);
            expect(created.isBuiltin).toBe(false);
            expect(created.archivedAt).toBeNull();
            expect(created.createdAt).toBeInstanceOf(Date);

            const found = await repository.findOneById(created.id);
            expect(found).toEqual(created);
        });
    });

    it('returns null when the person type does not exist', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            expect(
                await repository.findOneById(crypto.randomUUID()),
            ).toBeNull();
        });
    });

    it('assigns the next position after the current highest row', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            const first = await repository.create('first');
            expect(first.position).toBe(1);

            const second = await repository.create('second');
            expect(second.position).toBe(2);

            await database.client
                .insert(personTypeTable)
                .values({ name: 'seeded', position: 5 });

            const next = await repository.create('next');
            expect(next.position).toBe(6);
        });
    });

    it('pages person types ordered by position, archived included', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            const [zeta, alpha, middle] = await database.client
                .insert(personTypeTable)
                .values([
                    { name: 'zeta', position: 3 },
                    { name: 'alpha', position: 1 },
                    { name: 'middle', position: 2 },
                ])
                .returning();
            await repository.archiveById(middle.id);

            const pageOne = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 1, pageSize: 2 }),
            );
            expect(pageOne.data.map(type => type.name)).toEqual([
                'alpha',
                'middle',
            ]);
            expect(pageOne.total).toBe(3);
            expect(pageOne.page).toBe(1);

            const pageTwo = await repository.findWithPaginationOffsetByStaff(
                pagination.offset({ page: 2, pageSize: 2 }),
            );
            expect(pageTwo.data.map(type => type.id)).toEqual([zeta.id]);
            expect(alpha.position).toBe(1);
        });
    });

    it('reports a duplicate name as a unique violation', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create('Speaker');

            const error = await repository
                .create('Speaker')
                .catch((caught: unknown) => caught);
            expect(new DatabaseUtil().isUniqueViolation(error)).toBe(true);
        });
    });

    it('renames a person type', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create('Speaker');

            const renamed = await repository.updateNameById(
                created.id,
                'Talker',
            );
            expect(renamed?.name).toBe('Talker');

            const found = await repository.findOneById(created.id);
            expect(found?.name).toBe('Talker');
        });
    });

    it('archives a person type by stamping archivedAt', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create('Speaker');

            const archived = await repository.archiveById(created.id);
            expect(archived?.archivedAt).toBeInstanceOf(Date);

            const found = await repository.findOneById(created.id);
            expect(found?.archivedAt).toBeInstanceOf(Date);
        });
    });

    it('never renames or archives a built-in, and never renames an archived type', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const [builtin, archived] = await database.client
                .insert(personTypeTable)
                .values([
                    { name: 'staff', position: 1, isBuiltin: true },
                    { name: 'old', position: 2, archivedAt: new Date() },
                ])
                .returning();

            expect(await repository.updateNameById(builtin.id, 'x')).toBeNull();
            expect(await repository.archiveById(builtin.id)).toBeNull();
            expect(
                await repository.updateNameById(archived.id, 'y'),
            ).toBeNull();
            expect(await repository.findOneById(builtin.id)).toEqual(builtin);
            expect(await repository.findOneById(archived.id)).toEqual(archived);
        });
    });
});
