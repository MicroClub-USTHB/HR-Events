import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { DatabaseService } from '@common/database/services/database.service';
import { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';
import { submissionRegistrationOutboxTable } from '@modules/submission/tables/submission.registration-outbox.table';
import { RegistrationOutboxRepository } from '@modules/submission/repositories/submission.registration-outbox.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('RegistrationOutboxRepository (Integration)', () => {
    it('creates, finds and enforces uniqueness on idempotencyKey', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new RegistrationOutboxRepository(
                database as unknown as DatabaseService,
            );
            const formId = crypto.randomUUID();
            const idempotencyKey = `ref-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

            const created = await repository.create({
                formId,
                idempotencyKey,
                payload: { discord_id: 'user#0001' },
            });

            expect(created.id).toHaveLength(36);
            expect(created.formId).toBe(formId);
            expect(created.idempotencyKey).toBe(idempotencyKey);
            // Born claimed for the immediate send.
            expect(created.status).toBe(
                EnumRegistrationOutboxStatus.processing,
            );
            expect(created.attempts).toBe(1);
            expect(created.lockedUntil).not.toBeNull();
            expect(created.lastError).toBeNull();
            expect(created.sentAt).toBeNull();

            const byId = await repository.findById(created.id);
            expect(byId).toEqual(created);

            await expect(
                repository.create({
                    formId,
                    idempotencyKey,
                    payload: { discord_id: 'user#0002' },
                }),
            ).rejects.toThrow();
        });
    });

    it('leaves a freshly created row to its immediate send, then retries it per nextAttemptAt', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new RegistrationOutboxRepository(
                database as unknown as DatabaseService,
            );
            const formId = crypto.randomUUID();
            const row1 = await repository.create({
                formId,
                idempotencyKey: `ref-1-${crypto.randomUUID()}`,
                payload: { k: 'v1' },
            });
            const row2 = await repository.create({
                formId,
                idempotencyKey: `ref-2-${crypto.randomUUID()}`,
                payload: { k: 'v2' },
            });

            // Both are locked by the immediate send: the worker must not race it.
            const whileLocked = await repository.claimPendingBatch(10);
            expect(whileLocked.map(r => r.id)).not.toContain(row1.id);
            expect(whileLocked.map(r => r.id)).not.toContain(row2.id);

            // The send failed with a retry in the past (row1) and in the future (row2).
            await repository.markFailed(row1.id, 'E1', new Date(0));
            await repository.markFailed(
                row2.id,
                'E2',
                new Date(Date.now() + 600000),
            );

            const claimed = await repository.claimPendingBatch(10);
            const claimedRow1 = claimed.find(r => r.id === row1.id);
            expect(claimedRow1?.status).toBe(
                EnumRegistrationOutboxStatus.processing,
            );
            expect(claimedRow1?.attempts).toBe(2);
            expect(claimed.map(r => r.id)).not.toContain(row2.id);

            // A sent row is never claimed again.
            await repository.markSent(row1.id);
            await database.client
                .update(submissionRegistrationOutboxTable)
                .set({ nextAttemptAt: new Date(0) })
                .where(eq(submissionRegistrationOutboxTable.id, row1.id));
            const afterSent = await repository.claimPendingBatch(10);
            expect(afterSent.map(r => r.id)).not.toContain(row1.id);
        });
    });

    it('reclaims a processing row whose send crashed once its lock expires', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new RegistrationOutboxRepository(
                database as unknown as DatabaseService,
            );
            const row = await repository.create({
                formId: crypto.randomUUID(),
                idempotencyKey: `ref-crash-${crypto.randomUUID()}`,
                payload: { k: 'v' },
            });

            // Simulate the process dying mid-send: the lock simply runs out.
            await database.client
                .update(submissionRegistrationOutboxTable)
                .set({ lockedUntil: new Date(0) })
                .where(eq(submissionRegistrationOutboxTable.id, row.id));

            const claimed = await repository.claimPendingBatch(10);
            const reclaimed = claimed.find(r => r.id === row.id);
            expect(reclaimed?.attempts).toBe(2);
            expect(reclaimed?.lockedUntil?.getTime()).toBeGreaterThan(
                Date.now() - 1000,
            );
        });
    });

    it('accurately counts pending submissions and retrieves last error', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new RegistrationOutboxRepository(
                database as unknown as DatabaseService,
            );
            const formId = crypto.randomUUID();

            expect(await repository.countPendingByFormId(formId)).toBe(0);
            expect(await repository.findLastErrorByFormId(formId)).toBeNull();

            const row1 = await repository.create({
                formId,
                idempotencyKey: `ref-err-1-${Date.now()}`,
                payload: { k: 'v1' },
            });

            await repository.create({
                formId,
                idempotencyKey: `ref-err-2-${Date.now()}`,
                payload: { k: 'v2' },
            });

            expect(await repository.countPendingByFormId(formId)).toBe(2);

            await repository.markFailed(
                row1.id,
                'MCID down 503',
                new Date(),
            );

            expect(await repository.findLastErrorByFormId(formId)).toBe(
                'MCID down 503',
            );
            expect(await repository.countPendingByFormId(formId)).toBe(2);

            await repository.markSent(row1.id);
            expect(await repository.countPendingByFormId(formId)).toBe(1);
        });
    });
});
