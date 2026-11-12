import { describe, expect, it } from 'vitest';
import type { DatabaseService } from '@common/database/services/database.service';
import { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';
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
            expect(created.status).toBe(EnumRegistrationOutboxStatus.pending);
            expect(created.attempts).toBe(0);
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

    it('claims pending batch respecting limit and nextAttemptAt', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new RegistrationOutboxRepository(
                database as unknown as DatabaseService,
            );
            const formId = crypto.randomUUID();

            const row1 = await repository.create({
                formId,
                idempotencyKey: `ref-1-${Date.now()}`,
                payload: { k: 'v1' },
            });

            const row2 = await repository.create({
                formId,
                idempotencyKey: `ref-2-${Date.now()}`,
                payload: { k: 'v2' },
            });

            const claimedBatch1 = await repository.claimPendingBatch(1);
            expect(claimedBatch1).toHaveLength(1);

            const claimedBatch2 = await repository.claimPendingBatch(5);
            expect(claimedBatch2.length).toBeGreaterThanOrEqual(1);

            // Mark row1 failed with future retry
            const future = new Date(Date.now() + 600000);
            await repository.markFailed(
                row1.id,
                'Temporary network failure',
                future,
            );

            // Mark row2 sent
            await repository.markSent(row2.id);

            const pendingAfter = await repository.claimPendingBatch(10);
            const claimedIds = pendingAfter.map(r => r.id);
            expect(claimedIds).not.toContain(row1.id);
            expect(claimedIds).not.toContain(row2.id);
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
