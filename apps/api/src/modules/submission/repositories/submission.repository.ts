import { Injectable } from '@nestjs/common';
import {
    and,
    count,
    desc,
    eq,
    gte,
    ilike,
    inArray,
    isNotNull,
    isNull,
    lte,
    or,
    sql,
    type SQL,
} from 'drizzle-orm';
import type {
    IDatabaseClient,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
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
    ISubmissionListFilters,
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

    private async selectCursor(
        client: IDatabaseClient | IDatabaseTransactionClient,
        formId: string,
    ): Promise<IIngestCursor | null> {
        const rows = await client
            .select()
            .from(ingestCursorTable)
            .where(eq(ingestCursorTable.formId, formId))
            .limit(1);

        return rows[0] ?? null;
    }

    private async writeCursor(
        client: IDatabaseClient | IDatabaseTransactionClient,
        formId: string,
        cursor: string,
        lastError: string | null,
    ): Promise<IIngestCursor> {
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

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        filters: ISubmissionListFilters,
    ): Promise<IResponsePaginationReturn<ISubmission>> {
        const client = this.databaseService.client;
        const conditions: (SQL | undefined)[] = [
            eq(submissionTable.formId, filters.formId),
        ];

        if (filters.isCurrent !== undefined) {
            conditions.push(eq(submissionTable.isCurrent, filters.isCurrent));
        }

        if (filters.linked === true) {
            conditions.push(isNotNull(submissionTable.eventPersonId));
        } else if (filters.linked === false) {
            conditions.push(isNull(submissionTable.eventPersonId));
        }

        if (filters.dateFrom) {
            conditions.push(gte(submissionTable.receivedAt, filters.dateFrom));
        }

        if (filters.dateTo) {
            conditions.push(lte(submissionTable.receivedAt, filters.dateTo));
        }

        if (filters.eventPersonIds !== undefined) {
            if (filters.eventPersonIds.length === 0) {
                conditions.push(sql`1 = 0`);
            } else {
                conditions.push(
                    inArray(
                        submissionTable.eventPersonId,
                        filters.eventPersonIds,
                    ),
                );
            }
        }

        if (filters.search && filters.search.trim()) {
            const escaped = filters.search
                .trim()
                .replace(/[\\%_]/g, c => `\\${c}`);
            const term = `%${escaped}%`;
            const searchEventPersonIds = filters.searchEventPersonIds ?? [];
            conditions.push(
                or(
                    ilike(submissionTable.submitterEmail, term),
                    ilike(submissionTable.submitterDiscordId, term),
                    searchEventPersonIds.length > 0
                        ? inArray(
                              submissionTable.eventPersonId,
                              searchEventPersonIds,
                          )
                        : undefined,
                    sql`EXISTS (
                        SELECT 1 FROM ${answerTable}
                        WHERE ${answerTable.submissionId} = ${submissionTable.id}
                        AND ${answerTable.value}::text ILIKE ${term}
                    )`,
                ),
            );
        }

        const filteredConditions = conditions.filter(
            (c): c is SQL => c !== undefined,
        );
        const where =
            filteredConditions.length > 0
                ? and(...filteredConditions)
                : undefined;

        const [data, totals] = await Promise.all([
            client
                .select()
                .from(submissionTable)
                .where(where)
                .orderBy(
                    desc(submissionTable.receivedAt),
                    desc(submissionTable.createdAt),
                )
                .limit(limit)
                .offset(offset),
            client
                .select({ total: count() })
                .from(submissionTable)
                .where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }

    async findAnswersBySubmissionIds(
        submissionIds: string[],
    ): Promise<IAnswer[]> {
        if (!submissionIds.length) {
            return [];
        }
        return this.databaseService.client
            .select()
            .from(answerTable)
            .where(inArray(answerTable.submissionId, submissionIds));
    }

    async findAnswersBySubmissionId(submissionId: string): Promise<IAnswer[]> {
        return this.databaseService.client
            .select()
            .from(answerTable)
            .where(eq(answerTable.submissionId, submissionId));
    }

    async findHistoryByEventPersonId(
        formId: string,
        eventPersonId: string,
    ): Promise<ISubmission[]> {
        return this.databaseService.client
            .select()
            .from(submissionTable)
            .where(
                and(
                    eq(submissionTable.formId, formId),
                    eq(submissionTable.eventPersonId, eventPersonId),
                ),
            )
            .orderBy(desc(submissionTable.receivedAt));
    }

    async findHistoryByEmail(
        formId: string,
        email: string,
    ): Promise<ISubmission[]> {
        return this.databaseService.client
            .select()
            .from(submissionTable)
            .where(
                and(
                    eq(submissionTable.formId, formId),
                    eq(submissionTable.submitterEmail, email),
                ),
            )
            .orderBy(desc(submissionTable.receivedAt));
    }

    async findOneById(id: string): Promise<ISubmission | null> {
        const rows = await this.databaseService.client
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByMcidSubmissionIdInTx(
        tx: IDatabaseTransactionClient,
        mcidSubmissionId: string,
    ): Promise<ISubmission | null> {
        const rows = await tx
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.mcidSubmissionId, mcidSubmissionId))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByClientRefInTx(
        tx: IDatabaseTransactionClient,
        clientRef: string,
    ): Promise<ISubmission | null> {
        const rows = await tx
            .select()
            .from(submissionTable)
            .where(eq(submissionTable.clientRef, clientRef))
            .limit(1);

        return rows[0] ?? null;
    }

    async findCursorByFormId(formId: string): Promise<IIngestCursor | null> {
        return this.selectCursor(this.databaseService.client, formId);
    }

    async findCursorByFormIdInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
    ): Promise<IIngestCursor | null> {
        return this.selectCursor(tx, formId);
    }

    async upsertCursor(
        formId: string,
        cursor: string,
        lastError: string | null,
    ): Promise<IIngestCursor> {
        return this.writeCursor(
            this.databaseService.client,
            formId,
            cursor,
            lastError,
        );
    }

    async upsertCursorInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
        cursor: string,
        lastError: string | null,
    ): Promise<IIngestCursor> {
        return this.writeCursor(tx, formId, cursor, lastError);
    }

    async create(dto: ISubmissionInsert): Promise<ISubmission> {
        const rows = await this.databaseService.client
            .insert(submissionTable)
            .values(dto)
            .returning();

        return rows[0] as ISubmission;
    }

    async createInTx(
        tx: IDatabaseTransactionClient,
        dto: ISubmissionInsert,
    ): Promise<ISubmission> {
        const rows = await tx.insert(submissionTable).values(dto).returning();

        return rows[0] as ISubmission;
    }

    async createAnswersInTx(
        tx: IDatabaseTransactionClient,
        answers: IAnswerInsert[],
    ): Promise<IAnswer[]> {
        if (!answers.length) {
            return [];
        }

        const rows = await tx.insert(answerTable).values(answers).returning();

        return rows as IAnswer[];
    }

    async demotePreviousSubmissionsInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
        eventPersonId: string,
    ): Promise<void> {
        await tx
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

    async tryAcquireAdvisoryLockInTx(
        tx: IDatabaseTransactionClient,
        formId: string,
    ): Promise<boolean> {
        const result = await tx.execute(
            sql`SELECT pg_try_advisory_xact_lock(hashtext(${'submission-pull:' + formId})) as locked`,
        );

        return Boolean(result.rows[0]?.locked);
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
