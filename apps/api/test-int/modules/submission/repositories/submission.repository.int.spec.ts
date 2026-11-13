import { randomUUID } from 'node:crypto';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { describe, expect, it } from 'vitest';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { DatabaseService } from '@common/database/services/database.service';
import { PaginationService } from '@common/pagination/services/pagination.service';
import { SubmissionRepository } from '@modules/submission/repositories/submission.repository';
import { readDatabaseUrl } from '@testint/support/database-url';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('SubmissionRepository (Integration)', () => {
    it('creates submissions and answers, and enforces uniqueness on mcidSubmissionId and clientRef', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formId = randomUUID();
            const mcidSubmissionId = `mcid-${randomUUID()}`;
            const clientRef = `client-${randomUUID()}`;
            const now = new Date();

            const created = await repository.create({
                formId,
                mcidSubmissionId,
                clientRef,
                receivedAt: now,
                submitterEmail: 'alice@example.com',
                submitterDiscordId: '123456789012345678',
                isCurrent: true,
            });

            expect(created.id).toHaveLength(36);
            expect(created.formId).toBe(formId);
            expect(created.mcidSubmissionId).toBe(mcidSubmissionId);
            expect(created.clientRef).toBe(clientRef);
            expect(created.isCurrent).toBe(true);

            const answers = await database.withTransaction(tx =>
                repository.createAnswersInTx(tx, [
                {
                    submissionId: created.id,
                    fieldKey: 'name',
                    value: 'Alice',
                },
                {
                    submissionId: created.id,
                    fieldKey: 'experience',
                    value: ['beginner', 'intermediate'],
                },
            ]),
            );

            expect(answers).toHaveLength(2);
            expect(answers[0].submissionId).toBe(created.id);
            expect(answers[0].fieldKey).toBe('name');
            expect(answers[0].value).toBe('Alice');

            // Unique violation on mcidSubmissionId
            await expect(
                repository.create({
                    formId,
                    mcidSubmissionId,
                    clientRef: `other-ref-${randomUUID()}`,
                    receivedAt: now,
                }),
            ).rejects.toThrow();

            // Unique violation on clientRef
            await expect(
                repository.create({
                    formId,
                    mcidSubmissionId: `other-mcid-${randomUUID()}`,
                    clientRef,
                    receivedAt: now,
                }),
            ).rejects.toThrow();
        });
    });

    it('demotes previous submissions for a person when a new submission arrives', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formId = randomUUID();
            const eventPersonId = randomUUID();

            const sub1 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-1-${randomUUID()}`,
                clientRef: `client-1-${randomUUID()}`,
                receivedAt: new Date(),
                eventPersonId,
                isCurrent: true,
            });

            expect(sub1.isCurrent).toBe(true);

            // Demote previous
            await database.withTransaction(tx =>
                repository.demotePreviousSubmissionsInTx(
                    tx,
                    formId,
                    eventPersonId,
                ),
            );

            const updatedSub1 = await repository.findOneById(sub1.id);
            expect(updatedSub1?.isCurrent).toBe(false);

            // Create new current
            const sub2 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-2-${randomUUID()}`,
                clientRef: `client-2-${randomUUID()}`,
                receivedAt: new Date(),
                eventPersonId,
                isCurrent: true,
            });

            expect(sub2.isCurrent).toBe(true);
        });
    });

    it('upserts cursor and retrieves last error and last pulled time', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formId = randomUUID();

            const initial = await repository.findCursorByFormId(formId);
            expect(initial).toBeNull();

            await repository.upsertCursor(formId, 'cur-page-1', null);

            const afterFirst = await repository.findCursorByFormId(formId);
            expect(afterFirst?.cursor).toBe('cur-page-1');
            expect(afterFirst?.lastError).toBeNull();

            // Upsert with error
            await repository.upsertCursor(formId, 'cur-page-2', 'MCID down');

            const afterSecond = await repository.findCursorByFormId(formId);
            expect(afterSecond?.cursor).toBe('cur-page-2');
            expect(afterSecond?.lastError).toBe('MCID down');

            const lastError = await repository.findLastErrorByFormId(formId);
            expect(lastError).toBe('MCID down');

            const lastPulled =
                await repository.findLastPulledAtByFormId(formId);
            expect(lastPulled).not.toBeNull();
        });
    });

    it('serializes concurrent pulls via postgres advisory lock', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl(), max: 2 });
        const database = drizzle(pool);
        const repository = new SubmissionRepository(
            { client: database } as unknown as DatabaseService,
            new PaginationService(),
        );

        const formId1 = randomUUID();
        const formId2 = randomUUID();

        const conn1 = await pool.connect();
        const conn2 = await pool.connect();
        const tx1 = drizzle(conn1) as unknown as IDatabaseTransactionClient;
        const tx2 = drizzle(conn2) as unknown as IDatabaseTransactionClient;

        try {
            await conn1.query('BEGIN');
            await conn2.query('BEGIN');

            const locked1 = await repository.tryAcquireAdvisoryLockInTx(tx1, formId1);
            expect(locked1).toBe(true);

            // Different form on conn2 can acquire simultaneously
            const lockedDifferentForm =
                await repository.tryAcquireAdvisoryLockInTx(tx2, formId2);
            expect(lockedDifferentForm).toBe(true);

            // Same form on conn2 cannot acquire (contested)
            const lockedSameForm =
                await repository.tryAcquireAdvisoryLockInTx(tx2, formId1);
            expect(lockedSameForm).toBe(false);

            // Commit conn1: lock on formId1 is released
            await conn1.query('COMMIT');

            // Now conn2 can acquire formId1
            const lockedAfterRelease =
                await repository.tryAcquireAdvisoryLockInTx(tx2, formId1);
            expect(lockedAfterRelease).toBe(true);

            await conn2.query('COMMIT');
        } finally {
            conn1.release();
            conn2.release();
            await pool.end();
        }
    });

    it('rolls back submission, answers, and cursor on transaction failure', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formId = randomUUID();
            const mcidSubmissionId = `mcid-rollback-${randomUUID()}`;

            await expect(
                database.withTransaction(async tx => {
                    const sub = await repository.createInTx(tx, {
                            formId,
                            mcidSubmissionId,
                            clientRef: `client-${randomUUID()}`,
                            receivedAt: new Date(),
                            isCurrent: true,
                        });

                    await repository.createAnswersInTx(tx, [
                            {
                                submissionId: sub.id,
                                fieldKey: 'test',
                                value: 'data',
                            },
                        ]);

                    await repository.upsertCursorInTx(tx, formId, 'failed-cursor', null);

                    // Simulate an unexpected failure
                    throw new Error('Transaction abort');
                }),
            ).rejects.toThrow('Transaction abort');

            // Assert nothing was committed
            const storedSub =
                await database.withTransaction(tx =>
                    repository.findOneByMcidSubmissionIdInTx(
                        tx,
                        mcidSubmissionId,
                    ),
                );
            expect(storedSub).toBeNull();

            const cursor = await repository.findCursorByFormId(formId);
            expect(cursor).toBeNull();
        });
    });

    it('refuses an answer whose submission does not exist (answers.submission_id fk)', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                new PaginationService(),
            );

            await expect(
                database.withTransaction(tx =>
                    repository.createAnswersInTx(tx, [
                        {
                            submissionId: randomUUID(),
                            fieldKey: 'name',
                            value: 'Ada',
                        },
                    ]),
                ),
            ).rejects.toThrow();
        });
    });
});
