import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { DatabaseService } from '@common/database/services/database.service';
import { EventPhaseRepository } from '@modules/event/repositories/event.phase.repository';
import type { IEventPhase } from '@modules/event/interfaces/event.phase.interface';
import { eventTable } from '@modules/event/tables/event.table';
import { readDatabaseUrl } from '@testint/support/database-url';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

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

function buildRepository(database: ITestDatabaseService): EventPhaseRepository {
    return new EventPhaseRepository(database as DatabaseService);
}

async function createPhase(
    repository: EventPhaseRepository,
    name: string,
    maxCount = 100,
): Promise<IEventPhase> {
    const created = await repository.create(name, maxCount);
    if (!created) {
        throw new Error(`expected the phase ${name} to be created`);
    }

    return created;
}

async function buildEvent(
    database: ITestDatabaseService,
    phaseId: string,
): Promise<void> {
    await database.client.insert(eventTable).values({
        name: 'hackathon',
        startsAt: new Date('2026-03-01T10:00:00.000Z'),
        endsAt: new Date('2026-03-01T12:00:00.000Z'),
        location: 'test room',
        phaseId,
    });
}

function buildRaceService(database: NodePgDatabase): DatabaseService {
    return {
        client: database,
        withTransaction: (
            callback: (tx: IDatabaseTransactionClient) => Promise<unknown>,
        ) => database.transaction(callback),
    } as unknown as DatabaseService;
}

function buildRaceRepositories(
    pool: Pool,
): [EventPhaseRepository, EventPhaseRepository] {
    return [
        new EventPhaseRepository(buildRaceService(drizzle(pool))),
        new EventPhaseRepository(buildRaceService(drizzle(pool))),
    ];
}

function raceNamePrefix(): string {
    return `race-${crypto.randomUUID()}`;
}

describe('EventPhaseRepository', () => {
    it('creates phases with sequential positions in creation order', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const ideation = await createPhase(repository, 'Ideation');
            const sponsors = await createPhase(repository, 'Sponsors');

            expect(ideation.id).toHaveLength(36);
            expect(ideation.name).toBe('Ideation');
            expect(ideation.position).toBe(1);
            expect(ideation.createdAt).toBeInstanceOf(Date);
            expect(sponsors.position).toBe(2);

            const ordered = await repository.findOrderedByStaff();
            expect(ordered.map(phase => phase.name)).toEqual([
                'Ideation',
                'Sponsors',
            ]);
        });
    });

    it('rejects a phase whose name is already taken', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await createPhase(repository, 'Ideation');
            const error = await repository
                .create('Ideation', 100)
                .catch(reason => reason);

            expect(pgErrorCodeOf(error)).toBe('23505');
            expect(await repository.findOrderedByStaff()).toHaveLength(1);
            expect(await repository.findOneById(first.id)).toMatchObject({
                name: 'Ideation',
                position: 1,
            });
        });
    });

    it('rejects renaming a phase to a name another phase already uses', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const ideation = await createPhase(repository, 'Ideation');
            const sponsors = await createPhase(repository, 'Sponsors');

            const error = await database
                .withTransaction(() =>
                    repository.updateNameById(sponsors.id, 'Ideation'),
                )
                .catch(reason => reason);

            expect(pgErrorCodeOf(error)).toBe('23505');
            expect(await repository.findOneById(sponsors.id)).toMatchObject({
                name: 'Sponsors',
                position: 2,
            });
            expect(await repository.findOneById(ideation.id)).toMatchObject({
                name: 'Ideation',
                position: 1,
            });
        });
    });

    it('refuses to delete a phase that an event references', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const referenced = await createPhase(repository, 'Ideation');
            await buildEvent(database, referenced.id);

            const error = await database
                .withTransaction(() => repository.deleteOneById(referenced.id))
                .catch(reason => reason);

            // PostgreSQL ≤17 reports a RESTRICT FK violation as `23503`,
            // PostgreSQL ≥18 (SQL standard compliant) as `23001`.
            expect(['23503', '23001']).toContain(pgErrorCodeOf(error));
            expect(await repository.findOneById(referenced.id)).not.toBeNull();
        });
    });

    it('deletes a phase that no event references', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const unused = await createPhase(repository, 'Ideation');

            const deleted = await repository.deleteOneById(unused.id);

            expect(deleted).toMatchObject({ id: unused.id, name: 'Ideation' });
            expect(await repository.findOneById(unused.id)).toBeNull();
        });
    });

    it('assigns distinct positions to two phases created concurrently', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl(), max: 2 });
        const prefix = raceNamePrefix();
        const [firstRepository, secondRepository] = buildRaceRepositories(pool);
        try {
            const [first, second] = await Promise.all([
                createPhase(firstRepository, `${prefix} Ideation`),
                createPhase(secondRepository, `${prefix} Sponsors`),
            ]);

            expect(first.name).toBe(`${prefix} Ideation`);
            expect(second.name).toBe(`${prefix} Sponsors`);
            expect(
                [first.position, second.position].sort((a, b) => a - b),
            ).toEqual([1, 2]);
        } finally {
            await pool.query('DELETE FROM event_phases WHERE name LIKE $1', [
                `${prefix} %`,
            ]);
            await pool.end();
        }
    });

    it('rejects exactly one of two concurrent phases with the same name', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl(), max: 2 });
        const prefix = raceNamePrefix();
        const [firstRepository, secondRepository] = buildRaceRepositories(pool);
        try {
            const settled = await Promise.allSettled([
                firstRepository.create(`${prefix} Ideation`, 100),
                secondRepository.create(`${prefix} Ideation`, 100),
            ]);
            const fulfilled = settled.filter(
                result => result.status === 'fulfilled',
            );
            const rejected = settled.filter(
                result => result.status === 'rejected',
            );

            expect(fulfilled).toHaveLength(1);
            expect(rejected).toHaveLength(1);
            expect(
                pgErrorCodeOf((rejected[0] as PromiseRejectedResult).reason),
            ).toBe('23505');
        } finally {
            await pool.query('DELETE FROM event_phases WHERE name LIKE $1', [
                `${prefix} %`,
            ]);
            await pool.end();
        }
    });
});
