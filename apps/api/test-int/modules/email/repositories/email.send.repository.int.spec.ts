import type { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { EmailTemplateKind } from '@hr-event/contracts';
import { EmailSendRepository } from '@modules/email/repositories/email.send.repository';
import type { IEmailSendInsertData } from '@modules/email/interfaces/email.send.interface';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const EventId = 'd3f4b1c5-4e88-4a12-8a58-8e2e04e78a51';
const OtherEventId = 'e4f5a6b7-8c9d-4e0f-9a1b-2c3d4e5f6a70';

function build(database: ITestDatabaseService): EmailSendRepository {
    return new EmailSendRepository(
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

function insertData(
    overrides: Partial<IEmailSendInsertData> = {},
): IEmailSendInsertData {
    const suffix = crypto.randomUUID().slice(0, 8);
    return {
        eventId: EventId,
        eventPersonId: crypto.randomUUID(),
        kind: 'accepted',
        templateId: crypto.randomUUID(),
        recipientEmail: `${suffix}@example.com`,
        recipientName: `Sara ${suffix}`,
        idempotencyKey: `${suffix}:accepted`,
        status: 'pending',
        attempts: 0,
        nextAttemptAt: new Date('2026-12-01T00:00:00Z'),
        createdBy: 'staff-1',
        ...overrides,
    };
}

async function insertMany(
    repository: EmailSendRepository,
    database: ITestDatabaseService,
    data: IEmailSendInsertData[],
) {
    return repository.createManyInTx(
        database.client as unknown as IDatabaseTransactionClient,
        data,
    );
}

describe('EmailSendRepository (integration)', () => {
    it('queues rows and reads one by id', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const [created] = await insertMany(repository, database, [
                insertData(),
            ]);

            expect(await repository.findOneById(created.id)).toEqual(created);
            expect(
                await repository.findOneById(crypto.randomUUID()),
            ).toBeNull();
        });
    });

    it('queues nobody twice on the idempotency key', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const key = 'same-key:accepted';
            const data = [
                insertData({ idempotencyKey: key }),
                insertData({ idempotencyKey: key }),
            ];

            const first = await insertMany(repository, database, data);
            expect(first).toHaveLength(1);
            expect(first[0].idempotencyKey).toBe(data[0].idempotencyKey);

            // a second confirm of the same rows queues nothing new
            const again = await insertMany(repository, database, data);
            expect(again).toHaveLength(0);
        });
    });

    it('lists the rows of one event for these kinds only', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const own = await insertMany(repository, database, [
                insertData({ kind: 'accepted' }),
                insertData({ kind: 'waitlisted' }),
            ]);
            const other = await insertMany(repository, database, [
                insertData({ eventId: OtherEventId }),
                insertData({ kind: 'rejected' }),
            ]);

            const accepted = (
                await repository.findAllByEventIdAndKinds(EventId, ['accepted'])
            ).map(row => row.id);
            expect(accepted).toEqual([own[0].id]);

            const both = (
                await repository.findAllByEventIdAndKinds(EventId, [
                    'accepted',
                    'waitlisted',
                    'rejected',
                ])
            )
                .map(row => row.id)
                .sort();
            expect(both).toEqual([own[0].id, own[1].id, other[1].id].sort());
        });
    });

    it('paginates one event with status and kind filters', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const failed = await insertMany(repository, database, [
                insertData({ status: 'failed' }),
                insertData({ status: 'failed', kind: 'rejected' }),
                insertData({ status: 'sent' }),
                insertData({ eventId: OtherEventId, status: 'failed' }),
            ]);

            const failedPage = await repository.findWithPaginationOffsetByStaff(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { eventId: EventId, status: 'failed' },
            );
            expect(failedPage.total).toBe(2);

            const failedAccepted =
                await repository.findWithPaginationOffsetByStaff(
                    { page: 1, pageSize: 20, limit: 20, offset: 0 },
                    { eventId: EventId, status: 'failed', kind: 'accepted' },
                );
            expect(failedAccepted.total).toBe(1);
            expect(failedAccepted.data[0].id).toBe(failed[0].id);

            const accepted = await repository.findWithPaginationOffsetByStaff(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { eventId: EventId, kind: 'accepted' },
            );
            expect(accepted.total).toBe(2);

            const sorted = await repository.findWithPaginationOffsetByStaff(
                { page: 1, pageSize: 20, limit: 20, offset: 0 },
                { eventId: EventId },
            );
            expect(sorted.total).toBe(3);
        });
    });

    it('updates one row', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const [created] = await insertMany(repository, database, [
                insertData(),
            ]);

            const updated = await repository.updateById(created.id, {
                status: 'failed',
                attempts: 3,
                lastError: 'smtp down',
            });

            expect(updated).toMatchObject({
                id: created.id,
                status: 'failed',
                attempts: 3,
                lastError: 'smtp down',
            });
        });
    });

    it('claims due rows with a lock, then nothing until the lock goes stale', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const tx = database.client as unknown as IDatabaseTransactionClient;
            const now = new Date();
            const lockedUntil = new Date(now.getTime() + 300_000);
            await insertMany(repository, database, [
                insertData({
                    nextAttemptAt: new Date(now.getTime() - 60_000),
                }),
                insertData({
                    status: 'pending',
                    nextAttemptAt: new Date(now.getTime() + 600_000),
                }),
                insertData({
                    status: 'sent',
                    nextAttemptAt: new Date(now.getTime() - 60_000),
                }),
                insertData({
                    status: 'failed',
                    nextAttemptAt: new Date(now.getTime() - 60_000),
                }),
            ]);

            const claimed = await repository.claimDueForSendInTx(
                tx,
                25,
                now,
                lockedUntil,
            );

            expect(claimed).toHaveLength(1);
            expect(claimed[0]).toMatchObject({
                status: 'sending',
                attempts: 1,
                lockedUntil,
            });

            // the lock and the new status keep other workers away
            const again = await repository.claimDueForSendInTx(
                tx,
                25,
                now,
                lockedUntil,
            );
            expect(again).toHaveLength(0);

            // a stale lock and the row whose next attempt is due are picked up
            const later = new Date(now.getTime() + 600_000);
            const stale = await repository.claimDueForSendInTx(
                tx,
                25,
                later,
                new Date(later.getTime() + 300_000),
            );
            expect(stale).toHaveLength(2);
            expect(
                stale.map(row => row.attempts).sort((a, b) => a - b),
            ).toEqual([1, 2]);
        });
    });

    it('re-queues only the failed rows of one event and kind', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const resetAt = new Date('2026-12-10T00:00:00Z');
            const failed = await insertMany(repository, database, [
                insertData({ status: 'failed', attempts: 5, lastError: 'x' }),
                insertData({
                    status: 'failed',
                    kind: 'rejected',
                    attempts: 5,
                }),
                insertData({ status: 'sent' }),
                insertData({ eventId: OtherEventId, status: 'failed' }),
            ]);

            const reset = await repository.resetFailedByEventIdAndKind(
                EventId,
                'accepted',
                resetAt,
            );

            expect(reset).toHaveLength(1);
            expect(reset[0].id).toBe(failed[0].id);
            expect(reset[0]).toMatchObject({
                status: 'pending',
                attempts: 0,
                lockedUntil: null,
                lastError: null,
                nextAttemptAt: resetAt,
            });

            expect(
                await repository.findAllByEventIdAndKinds(EventId, [
                    'accepted' as EmailTemplateKind,
                ]),
            ).toHaveLength(2);
        });
    });
});
