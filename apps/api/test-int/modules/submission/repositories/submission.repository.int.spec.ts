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

            const locked1 = await repository.tryAcquireAdvisoryLockInTx(
                tx1,
                formId1,
            );
            expect(locked1).toBe(true);

            // Different form on conn2 can acquire simultaneously
            const lockedDifferentForm =
                await repository.tryAcquireAdvisoryLockInTx(tx2, formId2);
            expect(lockedDifferentForm).toBe(true);

            // Same form on conn2 cannot acquire (contested)
            const lockedSameForm = await repository.tryAcquireAdvisoryLockInTx(
                tx2,
                formId1,
            );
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

                    await repository.upsertCursorInTx(
                        tx,
                        formId,
                        'failed-cursor',
                        null,
                    );

                    // Simulate an unexpected failure
                    throw new Error('Transaction abort');
                }),
            ).rejects.toThrow('Transaction abort');

            // Assert nothing was committed
            const storedSub = await database.withTransaction(tx =>
                repository.findOneByMcidSubmissionIdInTx(tx, mcidSubmissionId),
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

    it('findWithPaginationOffsetByStaff filters by formId, isCurrent, linked, dates, and eventPersonIds', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formA = randomUUID();
            const formB = randomUUID();
            const ep1 = randomUUID();
            const ep2 = randomUUID();

            const sub1 = await repository.create({
                formId: formA,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-10T10:00:00Z'),
                eventPersonId: ep1,
                isCurrent: true,
            });

            const sub2 = await repository.create({
                formId: formA,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-09T10:00:00Z'),
                eventPersonId: ep1,
                isCurrent: false,
            });

            const sub3 = await repository.create({
                formId: formA,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-11T10:00:00Z'),
                eventPersonId: null,
                isCurrent: true,
                unlinkedReason: 'non_member',
            });

            const sub4 = await repository.create({
                formId: formA,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-12T10:00:00Z'),
                eventPersonId: ep2,
                isCurrent: true,
            });

            // Submission on form B
            await repository.create({
                formId: formB,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-10T10:00:00Z'),
                eventPersonId: ep1,
                isCurrent: true,
            });

            const baseParams = { page: 1, pageSize: 20, limit: 20, offset: 0 };

            // Filter by formId
            const formAResult =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId: formA,
                });
            expect(formAResult.total).toBe(4);
            expect(formAResult.data.map(s => s.id)).toEqual([
                sub4.id,
                sub3.id,
                sub1.id,
                sub2.id,
            ]);

            // Filter isCurrent
            const currentResult =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId: formA,
                    isCurrent: true,
                });
            expect(currentResult.total).toBe(3);
            expect(currentResult.data.map(s => s.id)).toEqual([
                sub4.id,
                sub3.id,
                sub1.id,
            ]);

            // Filter linked: true
            const linkedResult =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId: formA,
                    linked: true,
                });
            expect(linkedResult.total).toBe(3);
            expect(linkedResult.data.map(s => s.id)).toEqual([
                sub4.id,
                sub1.id,
                sub2.id,
            ]);

            // Filter linked: false
            const unlinkedResult =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId: formA,
                    linked: false,
                });
            expect(unlinkedResult.total).toBe(1);
            expect(unlinkedResult.data[0].id).toBe(sub3.id);

            // Filter dateFrom / dateTo
            const dateResult = await repository.findWithPaginationOffsetByStaff(
                baseParams,
                {
                    formId: formA,
                    dateFrom: new Date('2026-10-11T00:00:00Z'),
                    dateTo: new Date('2026-10-13T00:00:00Z'),
                },
            );
            expect(dateResult.total).toBe(2);
            expect(dateResult.data.map(s => s.id)).toEqual([sub4.id, sub3.id]);

            // Filter eventPersonIds
            const epResult = await repository.findWithPaginationOffsetByStaff(
                baseParams,
                {
                    formId: formA,
                    eventPersonIds: [ep2],
                },
            );
            expect(epResult.total).toBe(1);
            expect(epResult.data[0].id).toBe(sub4.id);

            // Empty eventPersonIds array returns 0
            const emptyEpResult =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId: formA,
                    eventPersonIds: [],
                });
            expect(emptyEpResult.total).toBe(0);
            expect(emptyEpResult.data).toHaveLength(0);
        });
    });

    it('findWithPaginationOffsetByStaff searches submitterEmail, submitterDiscordId, and answers JSON', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formId = randomUUID();

            const sub1 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-10T10:00:00Z'),
                submitterEmail: 'alice@example.com',
                submitterDiscordId: '111111111111111111',
                isCurrent: true,
            });
            await database.withTransaction(tx =>
                repository.createAnswersInTx(tx, [
                    {
                        submissionId: sub1.id,
                        fieldKey: 'motivation',
                        value: 'I love robotics',
                    },
                ]),
            );

            const sub2 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-11T10:00:00Z'),
                submitterEmail: 'bob@domain.org',
                submitterDiscordId: '222222222222222222',
                isCurrent: true,
            });
            await database.withTransaction(tx =>
                repository.createAnswersInTx(tx, [
                    {
                        submissionId: sub2.id,
                        fieldKey: 'name',
                        value: 'Robert King',
                    },
                ]),
            );

            const sub3 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-12T10:00:00Z'),
                submitterEmail: 'charlie@web.io',
                submitterDiscordId: '333333333333333333',
                isCurrent: true,
            });
            await database.withTransaction(tx =>
                repository.createAnswersInTx(tx, [
                    {
                        submissionId: sub3.id,
                        fieldKey: 'skills',
                        value: ['python', 'electronics'],
                    },
                ]),
            );

            const baseParams = { page: 1, pageSize: 20, limit: 20, offset: 0 };

            // Search by email
            const emailSearch =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId,
                    search: 'alice',
                });
            expect(emailSearch.total).toBe(1);
            expect(emailSearch.data[0].id).toBe(sub1.id);

            // Search by discord ID
            const discordSearch =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId,
                    search: '222222',
                });
            expect(discordSearch.total).toBe(1);
            expect(discordSearch.data[0].id).toBe(sub2.id);

            // Search in answers string
            const answerSearch =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId,
                    search: 'robotics',
                });
            expect(answerSearch.total).toBe(1);
            expect(answerSearch.data[0].id).toBe(sub1.id);

            // Search in answers JSON array
            const arraySearch =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId,
                    search: 'electronics',
                });
            expect(arraySearch.total).toBe(1);
            expect(arraySearch.data[0].id).toBe(sub3.id);

            // Search no match
            const noMatchSearch =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId,
                    search: 'nomatch',
                });
            expect(noMatchSearch.total).toBe(0);

            // LIKE wildcards in the term match literally
            const wildcardSearch =
                await repository.findWithPaginationOffsetByStaff(baseParams, {
                    formId,
                    search: '%',
                });
            expect(wildcardSearch.total).toBe(0);

            // Event persons matched by name (resolved by the person domain)
            const eventPersonId = randomUUID();
            const linked = await repository.create({
                formId,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-13T10:00:00Z'),
                submitterEmail: 'dana@web.io',
                eventPersonId,
                isCurrent: true,
            });
            const nameSearch = await repository.findWithPaginationOffsetByStaff(
                baseParams,
                {
                    formId,
                    search: 'Dana Smith',
                    searchEventPersonIds: [eventPersonId],
                },
            );
            expect(nameSearch.total).toBe(1);
            expect(nameSearch.data[0].id).toBe(linked.id);
        });
    });

    it('reads answer values back with their JSON type (a numeric text stays text)', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                new PaginationService(),
            );
            const submission = await repository.create({
                formId: randomUUID(),
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-01T10:00:00Z'),
                isCurrent: true,
            });
            const values: Record<string, unknown> = {
                discord_id: '1128450529710854185',
                flag: 'true',
                age: 25,
                choices: ['a', 'b'],
            };
            await database.withTransaction(tx =>
                repository.createAnswersInTx(
                    tx,
                    Object.entries(values).map(([fieldKey, value]) => ({
                        submissionId: submission.id,
                        fieldKey,
                        value,
                    })),
                ),
            );

            const answers = await repository.findAnswersBySubmissionId(
                submission.id,
            );
            expect(
                Object.fromEntries(answers.map(a => [a.fieldKey, a.value])),
            ).toEqual(values);
        });
    });

    it('findAnswersBySubmissionIds, findAnswersBySubmissionId, and findHistory work as expected', async () => {
        await withIsolatedDatabase(async database => {
            const paginationService = new PaginationService();
            const repository = new SubmissionRepository(
                database as unknown as DatabaseService,
                paginationService,
            );

            const formId = randomUUID();
            const ep1 = randomUUID();

            const sub1 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-01T10:00:00Z'),
                eventPersonId: ep1,
                submitterEmail: 'dan@test.com',
                isCurrent: false,
            });
            await database.withTransaction(tx =>
                repository.createAnswersInTx(tx, [
                    {
                        submissionId: sub1.id,
                        fieldKey: 'name',
                        value: 'Dan Old',
                    },
                ]),
            );

            const sub2 = await repository.create({
                formId,
                mcidSubmissionId: `mcid-${randomUUID()}`,
                clientRef: `ref-${randomUUID()}`,
                receivedAt: new Date('2026-10-02T10:00:00Z'),
                eventPersonId: ep1,
                submitterEmail: 'dan@test.com',
                isCurrent: true,
            });
            await database.withTransaction(tx =>
                repository.createAnswersInTx(tx, [
                    {
                        submissionId: sub2.id,
                        fieldKey: 'name',
                        value: 'Dan Current',
                    },
                    {
                        submissionId: sub2.id,
                        fieldKey: 'age',
                        value: 25,
                    },
                ]),
            );

            // Batch answers by IDs
            const batchAnswers = await repository.findAnswersBySubmissionIds([
                sub1.id,
                sub2.id,
            ]);
            expect(batchAnswers).toHaveLength(3);

            // Single submission answers
            const sub2Answers = await repository.findAnswersBySubmissionId(
                sub2.id,
            );
            expect(sub2Answers).toHaveLength(2);
            expect(sub2Answers.map(a => a.fieldKey).sort()).toEqual([
                'age',
                'name',
            ]);

            // History by eventPersonId
            const epHistory = await repository.findHistoryByEventPersonId(
                formId,
                ep1,
            );
            expect(epHistory).toHaveLength(2);
            expect(epHistory[0].id).toBe(sub2.id); // newer first
            expect(epHistory[1].id).toBe(sub1.id);

            // History by email
            const emailHistory = await repository.findHistoryByEmail(
                formId,
                'dan@test.com',
            );
            expect(emailHistory).toHaveLength(2);
            expect(emailHistory[0].id).toBe(sub2.id);
            expect(emailHistory[1].id).toBe(sub1.id);
        });
    });
});
