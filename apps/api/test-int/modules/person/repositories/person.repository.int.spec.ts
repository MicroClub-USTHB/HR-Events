import type { DatabaseService } from '@common/database/services/database.service';
import type { IPersonInsertData } from '@modules/person/interfaces/person.interface';
import { PersonRepository } from '@modules/person/repositories/person.repository';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const email = 'aya@club.dz';
const discordId = '412345678901234567';

function buildData(
    overrides: Partial<IPersonInsertData> = {},
): IPersonInsertData {
    return {
        name: 'Aya Benali',
        email,
        discordId: null,
        organization: null,
        ...overrides,
    };
}

function buildRepository(database: ITestDatabaseService): PersonRepository {
    return new PersonRepository(database as DatabaseService);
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

describe('PersonRepository', () => {
    it('persists a person so it can be fetched by id', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());

            await expect(
                repository.findOneById(created.id),
            ).resolves.toEqual(created);
        });
    });

    it('accepts the same email when no Discord ID exists', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(buildData());

            const found = await repository.findOneByEmail(email);

            expect(found?.name).toBe('Aya Benali');
        });
    });

    it('rejects a second person on the same email with a unique violation', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(buildData());

            const error = await repository
                .create(buildData({ discordId: '5'.repeat(18) }))
                .catch((caught: unknown) => caught);

            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('rejects a second person on the same Discord ID', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(
                buildData({ discordId, email: 'one@club.dz' }),
            );

            const error = await repository
                .create(buildData({ discordId, email: 'two@club.dz' }))
                .catch((caught: unknown) => caught);

            expect(pgErrorCodeOf(error)).toBe('23505');
        });
    });

    it('looks a person up by Discord ID', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.create(buildData({ discordId }));

            const found = await repository.findOneByDiscordId(discordId);

            expect(found?.email).toBe(email);
        });
    });

    it('updates the profile fields and refreshes updatedAt', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const created = await repository.create(buildData());

            const updated = await repository.updateById(created.id, {
                name: 'Aya B.',
                organization: 'Nexa',
                phone: '0555',
                discordId,
            });

            expect(updated?.name).toBe('Aya B.');
            expect(updated?.organization).toBe('Nexa');
            expect(updated?.phone).toBe('0555');
            expect(updated?.discordId).toBe(discordId);
            expect(updated!.updatedAt.getTime()).toBeGreaterThanOrEqual(
                created.updatedAt.getTime(),
            );
        });
    });
});
