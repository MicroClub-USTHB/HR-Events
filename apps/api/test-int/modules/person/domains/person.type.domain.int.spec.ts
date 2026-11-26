import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { PersonTypeDomain } from '@modules/person/domains/person.type.domain';
import { PersonTypeBuiltinLockedException } from '@modules/person/exceptions/person.type.builtin-locked.exception';
import { PersonTypeNameTakenException } from '@modules/person/exceptions/person.type.name-taken.exception';
import { PersonTypeRepository } from '@modules/person/repositories/person.type.repository';
import { personTypeTable } from '@modules/person/tables/person.type.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

function buildDomain(database: ITestDatabaseService): PersonTypeDomain {
    const repository = new PersonTypeRepository(
        database as DatabaseService,
        new PaginationService(),
    );
    return new PersonTypeDomain(repository, new DatabaseUtil());
}

describe('PersonTypeDomain (integration)', () => {
    it('raises the name-taken rule when the name is already used', async () => {
        await withIsolatedDatabase(async database => {
            const domain = buildDomain(database);
            await domain.create({ name: 'Speaker' });

            await expect(
                domain.create({ name: 'Speaker' }),
            ).rejects.toBeInstanceOf(PersonTypeNameTakenException);
        });
    });

    it('locks a built-in type against renames and archiving', async () => {
        await withIsolatedDatabase(async database => {
            const [builtIn] = await database.client
                .insert(personTypeTable)
                .values({ name: 'staff', position: 1, isBuiltin: true })
                .returning();
            const domain = buildDomain(database);

            await expect(
                domain.update(builtIn.id, { name: 'crew' }),
            ).rejects.toBeInstanceOf(PersonTypeBuiltinLockedException);
            await expect(domain.archive(builtIn.id)).rejects.toBeInstanceOf(
                PersonTypeBuiltinLockedException,
            );
        });
    });
});
