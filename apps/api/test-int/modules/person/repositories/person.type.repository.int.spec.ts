import { eq } from 'drizzle-orm';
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
            const created = await repository.create('Speaker', 8);

            expect(created.id).toHaveLength(36);
            expect(created.name).toBe('Speaker');
            expect(created.position).toBe(8);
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

    it('takes the next free position after the highest one', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            expect(await repository.findNextPosition()).toBe(1);
            await repository.create('first', 5);

            expect(await repository.findNextPosition()).toBe(6);
        });
    });

    it('pages person types ordered by position, archived included', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const pagination = new PaginationService();
            const zeta = await repository.create('zeta', 3);
            const alpha = await repository.create('alpha', 1);
            const middle = await repository.create('middle', 2);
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
            await repository.create('Speaker', 1);

            const error = await repository
                .create('Speaker', 2)
                .catch((caught: unknown) => caught);
            expect(new DatabaseUtil().isUniqueViolation(error)).toBe(true);
        });
    });

    it('renames a person type', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create('Speaker', 1);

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
            const created = await repository.create('Speaker', 1);

            const archived = await repository.archiveById(created.id);
            expect(archived?.archivedAt).toBeInstanceOf(Date);

            const found = await repository.findOneById(created.id);
            expect(found?.archivedAt).toBeInstanceOf(Date);
        });
    });

    it('never clears archivedAt when renaming an archived type', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create('Speaker', 1);
            await repository.archiveById(created.id);

            const renamed = await repository.updateNameById(
                created.id,
                'Old Speaker',
            );
            expect(renamed?.name).toBe('Old Speaker');
            expect(renamed?.archivedAt).toBeInstanceOf(Date);

            const rows = await database.client
                .select()
                .from(personTypeTable)
                .where(eq(personTypeTable.id, created.id));
            expect(rows[0]?.name).toBe('Old Speaker');
            expect(rows[0]?.archivedAt).toBeInstanceOf(Date);
        });
    });
});
