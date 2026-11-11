import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@common/database/services/database.service';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IQRToken,
    IQRTokenInsertData,
} from '@modules/checkin/interfaces/checkin.interface';
import type { ICheckinRepository } from '@modules/checkin/interfaces/checkin.repository.interface';
import { qrTokenTable } from '@modules/checkin/tables/checkin.table';

@Injectable()
export class CheckinRepository implements ICheckinRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    async findOneById(id: string): Promise<IQRToken | null> {
        const rows = await this.databaseService.client
            .select()
            .from(qrTokenTable)
            .where(eq(qrTokenTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneByToken(token: string): Promise<IQRToken | null> {
        const rows = await this.databaseService.client
            .select()
            .from(qrTokenTable)
            .where(eq(qrTokenTable.token, token))
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneActiveByEventPersonId(
        eventPersonId: string,
    ): Promise<IQRToken | null> {
        const rows = await this.databaseService.client
            .select()
            .from(qrTokenTable)
            .where(
                and(
                    eq(qrTokenTable.eventPersonId, eventPersonId),
                    isNull(qrTokenTable.revokedAt),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneActiveByEventPersonIdForUpdateInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<IQRToken | null> {
        const rows = await tx
            .select()
            .from(qrTokenTable)
            .where(
                and(
                    eq(qrTokenTable.eventPersonId, eventPersonId),
                    isNull(qrTokenTable.revokedAt),
                ),
            )
            .limit(1)
            .for('update');

        return rows[0] ?? null;
    }

    // The single conditional update: one arrival is recorded even when two
    // scans race, because only the first statement matches the row.
    async checkinInTx(
        tx: IDatabaseTransactionClient,
        id: string,
        checkedInBy: string,
    ): Promise<IQRToken | null> {
        const rows = await tx
            .update(qrTokenTable)
            .set({
                checkedInAt: new Date(),
                checkedInBy,
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(qrTokenTable.id, id),
                    isNull(qrTokenTable.checkedInAt),
                    isNull(qrTokenTable.revokedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async issueInTx(
        tx: IDatabaseTransactionClient,
        data: IQRTokenInsertData,
    ): Promise<IQRToken> {
        // Idempotent against the partial unique index on the active token.
        const rows = await tx
            .insert(qrTokenTable)
            .values(data)
            .onConflictDoNothing({
                target: qrTokenTable.eventPersonId,
                where: sql`revoked_at is null`,
            })
            .returning();
        if (rows[0]) {
            return rows[0];
        }

        // A concurrent issue created the token between the lookup and here.
        const existing = await tx
            .select()
            .from(qrTokenTable)
            .where(
                and(
                    eq(qrTokenTable.eventPersonId, data.eventPersonId),
                    isNull(qrTokenTable.revokedAt),
                ),
            )
            .limit(1);

        return existing[0] as IQRToken;
    }

    async revokeActiveInTx(
        tx: IDatabaseTransactionClient,
        eventPersonId: string,
    ): Promise<IQRToken | null> {
        const rows = await tx
            .update(qrTokenTable)
            .set({ revokedAt: new Date(), updatedAt: new Date() })
            .where(
                and(
                    eq(qrTokenTable.eventPersonId, eventPersonId),
                    isNull(qrTokenTable.revokedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async findActiveWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        eventId: string,
    ): Promise<IResponsePaginationReturn<IQRToken>> {
        const filters = [
            eq(qrTokenTable.eventId, eventId),
            isNull(qrTokenTable.revokedAt),
        ];
        const where = and(...filters);
        const [data, totals] = await Promise.all([
            this.databaseService.client
                .select()
                .from(qrTokenTable)
                .where(where)
                .orderBy(desc(qrTokenTable.issuedAt), desc(qrTokenTable.id))
                .limit(limit)
                .offset(offset),
            this.databaseService.client
                .select({ total: count() })
                .from(qrTokenTable)
                .where(where),
        ]);
        const total = totals[0]?.total ?? 0;

        return this.paginationService.toResponse(data, total, {
            page,
            pageSize,
        });
    }
}
