import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, lt, lte, or, sql } from 'drizzle-orm';
import type { EmailSendStatus, EmailTemplateKind } from '@hr-event/contracts';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IEmailSend,
    IEmailSendInsertData,
    IEmailSendUpdateData,
} from '@modules/email/interfaces/email.send.interface';
import type { IEmailSendRepository } from '@modules/email/interfaces/email.send.repository.interface';
import { emailSendTable } from '@modules/email/tables/email.send.table';

@Injectable()
export class EmailSendRepository implements IEmailSendRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        {
            eventId,
            status,
            kind,
        }: {
            eventId: string;
            status?: EmailSendStatus;
            kind?: EmailTemplateKind;
        },
    ): Promise<IResponsePaginationReturn<IEmailSend>> {
        const filters = [eq(emailSendTable.eventId, eventId)];
        if (status) {
            filters.push(eq(emailSendTable.status, status));
        }
        if (kind) {
            filters.push(eq(emailSendTable.kind, kind));
        }
        const where = and(...filters);
        const [data, totals] = await Promise.all([
            this.databaseService.client
                .select()
                .from(emailSendTable)
                .where(where)
                .orderBy(asc(emailSendTable.createdAt), asc(emailSendTable.id))
                .limit(limit)
                .offset(offset),
            this.databaseService.client
                .select({ total: count() })
                .from(emailSendTable)
                .where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data as IEmailSend[], total, {
            page,
            pageSize,
        });
    }

    /** Rows already queued for these kinds, whatever their status. */
    async findAllByEventIdAndKinds(
        eventId: string,
        kinds: EmailTemplateKind[],
    ): Promise<IEmailSend[]> {
        if (kinds.length === 0) {
            return [];
        }

        const rows = await this.databaseService.client
            .select()
            .from(emailSendTable)
            .where(
                and(
                    eq(emailSendTable.eventId, eventId),
                    inArray(emailSendTable.kind, kinds),
                ),
            );

        return rows as IEmailSend[];
    }

    async findOneById(id: string): Promise<IEmailSend | null> {
        const rows = await this.databaseService.client
            .select()
            .from(emailSendTable)
            .where(eq(emailSendTable.id, id))
            .limit(1);

        return (rows[0] as IEmailSend | undefined) ?? null;
    }

    /**
     * Queues the rows of one send in the caller's transaction; an idempotency
     * key already present is skipped, so a double confirm queues nobody twice.
     */
    async createManyInTx(
        tx: IDatabaseTransactionClient,
        data: IEmailSendInsertData[],
    ): Promise<IEmailSend[]> {
        if (data.length === 0) {
            return [];
        }

        const rows = await tx
            .insert(emailSendTable)
            .values(data)
            .onConflictDoNothing({
                target: emailSendTable.idempotencyKey,
            })
            .returning();

        return rows as IEmailSend[];
    }

    /**
     * Claims due rows for delivery inside the caller's transaction: marks them
     * `sending`, bumps `attempts` and locks them against other workers.
     */
    async claimDueForSendInTx(
        tx: IDatabaseTransactionClient,
        batchSize: number,
        now: Date,
        lockedUntil: Date,
    ): Promise<IEmailSend[]> {
        const due = await tx
            .select({ id: emailSendTable.id })
            .from(emailSendTable)
            .where(
                and(
                    lte(emailSendTable.nextAttemptAt, now),
                    or(
                        eq(emailSendTable.status, 'pending'),
                        and(
                            eq(emailSendTable.status, 'sending'),
                            lt(emailSendTable.lockedUntil, now),
                        ),
                    ),
                ),
            )
            .orderBy(asc(emailSendTable.createdAt), asc(emailSendTable.id))
            .limit(batchSize)
            .for('update', { skipLocked: true });
        if (due.length === 0) {
            return [];
        }

        const rows = await tx
            .update(emailSendTable)
            .set({
                status: 'sending',
                attempts: sql`${emailSendTable.attempts} + 1`,
                lockedUntil,
                updatedAt: now,
            })
            .where(
                inArray(
                    emailSendTable.id,
                    due.map(claimed => claimed.id),
                ),
            )
            .returning();

        return rows as IEmailSend[];
    }

    async updateById(
        id: string,
        data: IEmailSendUpdateData,
    ): Promise<IEmailSend | null> {
        const rows = await this.databaseService.client
            .update(emailSendTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(emailSendTable.id, id))
            .returning();

        return (rows[0] as IEmailSend | undefined) ?? null;
    }

    async updateByIdInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        data: IEmailSendUpdateData,
    ): Promise<IEmailSend | null> {
        const rows = await tx
            .update(emailSendTable)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(emailSendTable.id, id))
            .returning();

        return (rows[0] as IEmailSend | undefined) ?? null;
    }

    /** Re-queues every failed row of an event and kind for a fresh attempt cycle. */
    async resetFailedByEventIdAndKind(
        eventId: string,
        kind: EmailTemplateKind,
        resetAt: Date,
    ): Promise<IEmailSend[]> {
        const rows = await this.databaseService.client
            .update(emailSendTable)
            .set({
                status: 'pending',
                attempts: 0,
                nextAttemptAt: resetAt,
                lockedUntil: null,
                lastError: null,
                updatedAt: resetAt,
            })
            .where(
                and(
                    eq(emailSendTable.eventId, eventId),
                    eq(emailSendTable.kind, kind),
                    eq(emailSendTable.status, 'failed'),
                ),
            )
            .returning();

        return rows as IEmailSend[];
    }
}
