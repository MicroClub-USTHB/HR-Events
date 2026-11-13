import { Injectable } from '@nestjs/common';
import {
    and,
    asc,
    count,
    desc,
    eq,
    inArray,
    isNotNull,
    ne,
    sql,
} from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import { OutboxLockSeconds } from '@modules/submission/constants/submission.constant';
import { EnumRegistrationOutboxStatus } from '@modules/submission/enums/submission.registration-outbox-status.enum';
import type {
    IRegistrationOutbox,
    IRegistrationOutboxCreate,
} from '@modules/submission/interfaces/submission.registration-outbox.interface';
import type { IRegistrationOutboxRepository } from '@modules/submission/interfaces/submission.registration-outbox.repository.interface';
import { submissionRegistrationOutboxTable } from '@modules/submission/tables/submission.registration-outbox.table';

@Injectable()
export class RegistrationOutboxRepository implements IRegistrationOutboxRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async create(
        data: IRegistrationOutboxCreate,
    ): Promise<IRegistrationOutbox> {
        const rows = await this.databaseService.client
            .insert(submissionRegistrationOutboxTable)
            .values({
                formId: data.formId,
                payload: data.payload,
                idempotencyKey: data.idempotencyKey,
                // Claimed at birth for the immediate send, so the worker cannot
                // pick it up concurrently; it takes over once the lock expires.
                status: EnumRegistrationOutboxStatus.processing,
                attempts: 1,
                lockedUntil: sql`NOW() + (${OutboxLockSeconds} * INTERVAL '1 second')`,
            })
            .returning();

        return rows[0] as IRegistrationOutbox;
    }

    async claimPendingBatch(
        limit = 10,
        lockSeconds = OutboxLockSeconds,
    ): Promise<IRegistrationOutbox[]> {
        return this.databaseService.withTransaction(async tx => {
            const rows = await tx
                .select({ id: submissionRegistrationOutboxTable.id })
                .from(submissionRegistrationOutboxTable)
                .where(
                    and(
                        // A `processing` row whose lock expired was abandoned by a crashed send.
                        ne(
                            submissionRegistrationOutboxTable.status,
                            EnumRegistrationOutboxStatus.sent,
                        ),
                        sql`${submissionRegistrationOutboxTable.nextAttemptAt} <= NOW()`,
                        sql`(${submissionRegistrationOutboxTable.lockedUntil} IS NULL OR ${submissionRegistrationOutboxTable.lockedUntil} <= NOW())`,
                    ),
                )
                .orderBy(asc(submissionRegistrationOutboxTable.nextAttemptAt))
                .limit(limit)
                .for('update', { skipLocked: true });

            if (!rows.length) {
                return [];
            }

            const idList = rows.map(r => r.id);
            return tx
                .update(submissionRegistrationOutboxTable)
                .set({
                    lockedUntil: sql`NOW() + (${lockSeconds} * INTERVAL '1 second')`,
                    status: EnumRegistrationOutboxStatus.processing,
                    attempts: sql`${submissionRegistrationOutboxTable.attempts} + 1`,
                    updatedAt: new Date(),
                })
                .where(inArray(submissionRegistrationOutboxTable.id, idList))
                .returning();
        });
    }

    async markSent(id: string): Promise<void> {
        await this.databaseService.client
            .update(submissionRegistrationOutboxTable)
            .set({
                status: EnumRegistrationOutboxStatus.sent,
                sentAt: new Date(),
                lockedUntil: null,
                lastError: null,
                updatedAt: new Date(),
            })
            .where(eq(submissionRegistrationOutboxTable.id, id));
    }

    async markFailed(
        id: string,
        error: string,
        nextAttemptAt: Date,
    ): Promise<void> {
        await this.databaseService.client
            .update(submissionRegistrationOutboxTable)
            .set({
                status: EnumRegistrationOutboxStatus.pending,
                lastError: error,
                nextAttemptAt,
                lockedUntil: null,
                updatedAt: new Date(),
            })
            .where(eq(submissionRegistrationOutboxTable.id, id));
    }

    async countPendingByFormId(formId: string): Promise<number> {
        const [res] = await this.databaseService.client
            .select({ total: count() })
            .from(submissionRegistrationOutboxTable)
            .where(
                and(
                    eq(submissionRegistrationOutboxTable.formId, formId),
                    inArray(submissionRegistrationOutboxTable.status, [
                        EnumRegistrationOutboxStatus.pending,
                        EnumRegistrationOutboxStatus.processing,
                    ]),
                ),
            );

        return res?.total ?? 0;
    }

    async findLastErrorByFormId(formId: string): Promise<string | null> {
        const [row] = await this.databaseService.client
            .select({ lastError: submissionRegistrationOutboxTable.lastError })
            .from(submissionRegistrationOutboxTable)
            .where(
                and(
                    eq(submissionRegistrationOutboxTable.formId, formId),
                    isNotNull(submissionRegistrationOutboxTable.lastError),
                ),
            )
            .orderBy(desc(submissionRegistrationOutboxTable.updatedAt))
            .limit(1);

        return row?.lastError ?? null;
    }

    async findById(id: string): Promise<IRegistrationOutbox | null> {
        const [row] = await this.databaseService.client
            .select()
            .from(submissionRegistrationOutboxTable)
            .where(eq(submissionRegistrationOutboxTable.id, id))
            .limit(1);

        return row ?? null;
    }
}
