import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { DatabaseService } from '@common/database/services/database.service';
import { CheckinRepository } from '@modules/checkin/repositories/checkin.repository';
import { qrTokenTable } from '@modules/checkin/tables/checkin.table';
import { readDatabaseUrl } from '@testint/support/database-url';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const eventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const eventPersonId = 'b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e';
const otherEventPersonId = 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f';

function buildRepository(database: ITestDatabaseService): CheckinRepository {
    return new CheckinRepository(
        database as DatabaseService,
        {
            toResponse: (
                data: unknown,
                total: number,
                meta: { page: number; pageSize: number },
            ) => ({ data, total, ...meta }),
        } as never,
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

function buildRaceService(database: NodePgDatabase): DatabaseService {
    return {
        client: database,
        withTransaction: (
            callback: (tx: IDatabaseTransactionClient) => Promise<unknown>,
        ) => database.transaction(callback),
    } as unknown as DatabaseService;
}

describe('CheckinRepository (integration)', () => {
    it('issues one token and finds it by token string', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            const created = await repository.issueInTx(
                database.client as never,
                {
                    eventPersonId,
                    eventId,
                    token: 'issued-token',
                },
            );

            expect(created.id).toHaveLength(36);
            expect(created.eventId).toBe(eventId);
            expect(created.checkedInAt).toBeNull();
            expect(created.revokedAt).toBeNull();

            const found = await repository.findOneByToken('issued-token');
            expect(found?.id).toBe(created.id);
        });
    });

    it('keeps issue idempotent: a second insert returns the active token', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await repository.issueInTx(database.client as never, {
                eventPersonId,
                eventId,
                token: 'first-token',
            });

            const second = await repository.issueInTx(
                database.client as never,
                {
                    eventPersonId,
                    eventId,
                    token: 'second-token',
                },
            );

            expect(second.id).toBe(first.id);
            expect(second.token).toBe('first-token');
        });
    });

    it('refuses a duplicate token string across event persons', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.issueInTx(database.client as never, {
                eventPersonId,
                eventId,
                token: 'shared-token',
            });

            await expect(
                database.client.insert(qrTokenTable).values({
                    eventPersonId: otherEventPersonId,
                    eventId,
                    token: 'shared-token',
                }),
            ).rejects.toSatisfy(error => pgErrorCodeOf(error) === '23505');
        });
    });

    it('allows a fresh token once the active one is revoked and keeps the revoked row', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await repository.issueInTx(database.client as never, {
                eventPersonId,
                eventId,
                token: 'old-token',
            });
            expect(
                await repository.revokeActiveInTx(
                    database.client as never,
                    eventPersonId,
                ),
            ).toMatchObject({ id: first.id });

            const second = await repository.issueInTx(
                database.client as never,
                {
                    eventPersonId,
                    eventId,
                    token: 'new-token',
                },
            );

            expect(second.token).toBe('new-token');
            expect(
                (await repository.findOneActiveByEventPersonId(eventPersonId))
                    ?.token,
            ).toBe('new-token');
            // The revoked row stays, so a scan of the old code is refused as revoked.
            expect(
                (await repository.findOneByToken('old-token'))?.revokedAt,
            ).not.toBeNull();
        });
    });

    it('records the arrival once: the second conditional update matches nothing', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const issued = await repository.issueInTx(
                database.client as never,
                {
                    eventPersonId,
                    eventId,
                    token: 'scan-token',
                },
            );

            const first = await repository.checkinInTx(
                database.client as never,
                issued.id,
                'scanner-1',
            );
            const second = await repository.checkinInTx(
                database.client as never,
                issued.id,
                'scanner-2',
            );

            expect(first).toMatchObject({
                checkedInBy: 'scanner-1',
            });
            expect(first?.checkedInAt).not.toBeNull();
            expect(second).toBeNull();
        });
    });

    it('never checks in a revoked token', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const issued = await repository.issueInTx(
                database.client as never,
                {
                    eventPersonId,
                    eventId,
                    token: 'revoked-scan-token',
                },
            );
            await repository.revokeActiveInTx(
                database.client as never,
                eventPersonId,
            );

            const checkedIn = await repository.checkinInTx(
                database.client as never,
                issued.id,
                'scanner-1',
            );

            expect(checkedIn).toBeNull();
        });
    });

    it('lists only the active tokens of one event, newest issued first', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            const first = await repository.issueInTx(database.client as never, {
                eventPersonId,
                eventId,
                token: 'list-token-1',
                issuedAt: new Date('2026-12-01T08:00:00Z'),
            });
            const second = await repository.issueInTx(
                database.client as never,
                {
                    eventPersonId: otherEventPersonId,
                    eventId,
                    token: 'list-token-2',
                    issuedAt: new Date('2026-12-02T08:00:00Z'),
                },
            );
            await repository.revokeActiveInTx(
                database.client as never,
                eventPersonId,
            );
            await repository.issueInTx(database.client as never, {
                eventPersonId,
                eventId,
                token: 'list-token-3',
                issuedAt: new Date('2026-12-03T08:00:00Z'),
            });

            const result =
                await repository.findActiveWithPaginationOffsetByStaff(
                    { page: 1, pageSize: 20, limit: 20, offset: 0 },
                    eventId,
                );

            expect(result.total).toBe(2);
            expect(result.data.map(row => row.token)).toEqual([
                'list-token-3',
                'list-token-2',
            ]);
            expect(second.issuedAt.getTime()).toBeGreaterThanOrEqual(
                first.issuedAt.getTime(),
            );
        });
    });

    it('records exactly one arrival when two scans race on two connections', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl(), max: 2 });
        const raceService = buildRaceService(drizzle(pool));
        const repository = new CheckinRepository(raceService, {
            toResponse: (data: unknown) => data,
        } as never);
        try {
            const seeded = await pool.query(
                `insert into qr_tokens (event_person_id, event_id, token)
                 values ($1, $2, $3) returning id`,
                [eventPersonId, eventId, 'race-token'],
            );
            const tokenId: string = seeded.rows[0].id;

            const results = await Promise.all([
                raceService.withTransaction(tx =>
                    repository.checkinInTx(tx, tokenId, 'scanner-1'),
                ),
                raceService.withTransaction(tx =>
                    repository.checkinInTx(tx, tokenId, 'scanner-2'),
                ),
            ]);

            const winners = results.filter(Boolean);
            expect(winners).toHaveLength(1);
            const winners2 = await pool.query(
                'select count(*)::int as total from qr_tokens where id = $1 and checked_in_at is not null',
                [tokenId],
            );
            expect(winners2.rows[0].total).toBe(1);
        } finally {
            await pool.query(
                'delete from qr_tokens where event_person_id = $1',
                [eventPersonId],
            );
            await pool.end();
        }
    });
});
