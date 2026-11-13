import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IAnswer,
    IAnswerInsert,
    IIngestCursor,
    ISubmission,
    ISubmissionInsert,
} from '@modules/submission/interfaces/submission.interface';
import type { ISubmissionRepository } from '@modules/submission/interfaces/submission.repository.interface';
import { answerTable } from '@modules/submission/tables/submission.answer.table';
import { ingestCursorTable } from '@modules/submission/tables/submission.ingest-cursor.table';
import { submissionTable } from '@modules/submission/tables/submission.table';

@Injectable()
export class SubmissionRepository implements ISubmissionRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findWithPaginationOffsetByStaff({
        page,
        pageSize,
        limit,
        offset,
    }: IPaginationOffsetParams): Promise<
        IResponsePaginationReturn<ISubmission>
    > {
        const client = this.databaseService.client;
        const [data, totals] = await Promise.all([
            client
                .select()
                .from(submissionTable)
                .orderBy(desc(submissionTable.createdAt))
                .limit(limit)
                .offset(offset),
            client.select({ total: count() }).from(submissionTable),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<ISubmission | null> {
        const rows = await this.databaseService.client
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByMcidSubmissionId(
        mcidSubmissionId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubmission | null> {
        const client = tx ?? this.databaseService.client;
        const rows = await client
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.mcidSubmissionId, mcidSubmissionId))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByClientRef(
        clientRef: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubmission | null> {
        const client = tx ?? this.databaseService.client;
        const rows = await client
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.clientRef, clientRef))
            .limit(1);

        return rows[0] ?? null;
    }

    async findCursorByFormId(
        formId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IIngestCursor | null> {
        const client = tx ?? this.databaseService.client;
        const rows = await client
            .select()
            .from(ingestCursorTable)
            .where(eq(ingestCursorTable.formId, formId))
            .limit(1);

        return rows[0] ?? null;
    }

    async upsertCursor(
        formId: string,
        cursor: string,
        lastError: string | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<IIngestCursor> {
        const client = tx ?? this.databaseService.client;
        const now = new Date();
        const rows = await client
            .insert(ingestCursorTable)
            .values({
                formId,
                cursor,
                lastError,
                lastPulledAt: now,
                updatedAt: now,
            })
            .onConflictDoUpdate({
                target: ingestCursorTable.formId,
                set: {
                    cursor,
                    lastError,
                    lastPulledAt: now,
                    updatedAt: now,
                },
            })
            .returning();

        return rows[0] as IIngestCursor;
    }

    async create(
        dto: ISubmissionInsert,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubmission> {
        const client = tx ?? this.databaseService.client;
        const rows = await client
            .insert(submissionTable)
            .values(dto)
            .returning();

        return rows[0] as ISubmission;
    }

    async createAnswers(
        answers: IAnswerInsert[],
        tx?: IDatabaseTransactionClient,
    ): Promise<IAnswer[]> {
        if (!answers.length) {
            return [];
        }

        const client = tx ?? this.databaseService.client;
        const rows = await client
            .insert(answerTable)
            .values(answers)
            .returning();

        return rows as IAnswer[];
    }

    async demotePreviousSubmissions(
        formId: string,
        eventPersonId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        const client = tx ?? this.databaseService.client;
        await client
            .update(submissionTable)
            .set({ isCurrent: false, updatedAt: new Date() })
            .where(
                and(
                    eq(submissionTable.formId, formId),
                    eq(submissionTable.eventPersonId, eventPersonId),
                    eq(submissionTable.isCurrent, true),
                ),
            );
    }

    async tryAcquireAdvisoryLock(
        formId: string,
        tx: IDatabaseTransactionClient,
    ): Promise<boolean> {
        const result = await tx.execute(
            sql`SELECT pg_try_advisory_xact_lock(hashtext(${'submission-pull:' + formId})) as locked`,
        );

        return Boolean(result.rows[0]?.locked);
    }

    async countUnlinkedByFormId(formId: string): Promise<number> {
        const rows = await this.databaseService.client
            .select({ total: count() })
            .from(submissionTable)
            .where(
                and(
                    eq(submissionTable.formId, formId),
                    isNull(submissionTable.eventPersonId),
                ),
            );

        return rows[0]?.total ?? 0;
    }

    async findLastErrorByFormId(formId: string): Promise<string | null> {
        const rows = await this.databaseService.client
            .select({ lastError: ingestCursorTable.lastError })
            .from(ingestCursorTable)
            .where(eq(ingestCursorTable.formId, formId))
            .limit(1);

        return rows[0]?.lastError ?? null;
    }

    async findLastPulledAtByFormId(formId: string): Promise<Date | null> {
        const rows = await this.databaseService.client
            .select({ lastPulledAt: ingestCursorTable.lastPulledAt })
            .from(ingestCursorTable)
            .where(eq(ingestCursorTable.formId, formId))
            .limit(1);

        return rows[0]?.lastPulledAt ?? null;
    }
}
