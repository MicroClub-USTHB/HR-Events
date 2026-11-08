import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, isNotNull, isNull, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPaginationOffsetParams } from '@common/pagination/interfaces/pagination.interface';
import { PaginationService } from '@common/pagination/services/pagination.service';
import type { IResponsePaginationReturn } from '@common/response/interfaces/response.interface';
import type {
    IMismatchListOptions,
    IPersonIdentityMismatch,
    IPersonIdentityMismatchDetail,
    IRecordMismatchInput,
} from '@modules/person/interfaces/person.identity-mismatch.interface';
import type { IPersonIdentityMismatchRepository } from '@modules/person/interfaces/person.identity-mismatch.repository.interface';
import { eventPersonTable } from '@modules/person/tables/person.event-person.table';
import { personIdentityMismatchTable } from '@modules/person/tables/person.identity-mismatch.table';
import { personTable } from '@modules/person/tables/person.table';

@Injectable()
export class PersonIdentityMismatchRepository implements IPersonIdentityMismatchRepository {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly paginationService: PaginationService,
    ) {}

    // One row per unresolved pair: seeing it again only moves last_seen_at. A dismissed pair is never
    // recorded again (null).
    async record(
        data: IRecordMismatchInput,
    ): Promise<IPersonIdentityMismatch | null> {
        const dismissed = await this.databaseService.client
            .select({ id: personIdentityMismatchTable.id })
            .from(personIdentityMismatchTable)
            .where(
                and(
                    eq(
                        personIdentityMismatchTable.keptPersonId,
                        data.keptPersonId,
                    ),
                    eq(
                        personIdentityMismatchTable.otherPersonId,
                        data.otherPersonId,
                    ),
                    eq(personIdentityMismatchTable.dismissed, true),
                ),
            )
            .limit(1);
        if (dismissed.length > 0) {
            return null;
        }

        const rows = await this.databaseService.client
            .insert(personIdentityMismatchTable)
            .values(data)
            .onConflictDoUpdate({
                target: [
                    personIdentityMismatchTable.keptPersonId,
                    personIdentityMismatchTable.otherPersonId,
                ],
                targetWhere: isNull(personIdentityMismatchTable.resolvedAt),
                set: { lastSeenAt: new Date() },
            })
            .returning();

        return rows[0] ?? null;
    }

    async findWithPaginationOffsetByStaff(
        { page, pageSize, limit, offset }: IPaginationOffsetParams,
        { eventId, resolved }: IMismatchListOptions,
    ): Promise<IResponsePaginationReturn<IPersonIdentityMismatchDetail>> {
        const kept = alias(personTable, 'kept_person');
        const other = alias(personTable, 'other_person');
        const keptLink = alias(eventPersonTable, 'kept_event_person');
        const otherLink = alias(eventPersonTable, 'other_event_person');
        // A mismatch belongs to a pair, not an event: it shows in every event either person is in,
        // and in the event it was found in.
        const where = and(
            or(
                eq(personIdentityMismatchTable.eventId, eventId),
                isNotNull(keptLink.id),
                isNotNull(otherLink.id),
            ),
            resolved
                ? isNotNull(personIdentityMismatchTable.resolvedAt)
                : isNull(personIdentityMismatchTable.resolvedAt),
        );
        const keptOn = and(
            eq(keptLink.personId, personIdentityMismatchTable.keptPersonId),
            eq(keptLink.eventId, eventId),
        );
        const otherOn = and(
            eq(otherLink.personId, personIdentityMismatchTable.otherPersonId),
            eq(otherLink.eventId, eventId),
        );
        const client = this.databaseService.client;
        const [rows, totals] = await Promise.all([
            client
                .select({
                    mismatch: personIdentityMismatchTable,
                    kept,
                    other,
                    keptEventPersonId: keptLink.id,
                    otherEventPersonId: otherLink.id,
                })
                .from(personIdentityMismatchTable)
                .innerJoin(
                    kept,
                    eq(personIdentityMismatchTable.keptPersonId, kept.id),
                )
                .innerJoin(
                    other,
                    eq(personIdentityMismatchTable.otherPersonId, other.id),
                )
                .leftJoin(keptLink, keptOn)
                .leftJoin(otherLink, otherOn)
                .where(where)
                .orderBy(
                    desc(personIdentityMismatchTable.lastSeenAt),
                    asc(personIdentityMismatchTable.id),
                )
                .limit(limit)
                .offset(offset),
            client
                .select({ total: count() })
                .from(personIdentityMismatchTable)
                .leftJoin(keptLink, keptOn)
                .leftJoin(otherLink, otherOn)
                .where(where),
        ]);
        const data = rows.map(row => ({
            ...row.mismatch,
            keptPerson: {
                personId: row.kept.id,
                eventPersonId: row.keptEventPersonId,
                name: row.kept.name,
                email: row.kept.email,
                discordId: row.kept.discordId,
                organization: row.kept.organization,
            },
            otherPerson: {
                personId: row.other.id,
                eventPersonId: row.otherEventPersonId,
                name: row.other.name,
                email: row.other.email,
                discordId: row.other.discordId,
                organization: row.other.organization,
            },
        }));

        return this.paginationService.toResponse(data, totals[0]?.total ?? 0, {
            page,
            pageSize,
        });
    }

    async findOneById(id: string): Promise<IPersonIdentityMismatch | null> {
        const rows = await this.databaseService.client
            .select()
            .from(personIdentityMismatchTable)
            .where(eq(personIdentityMismatchTable.id, id))
            .limit(1);

        return rows[0] ?? null;
    }

    // Conditional update: two concurrent resolves cannot both win.
    async resolveById(
        id: string,
        resolvedBy: string,
        dismissed: boolean,
    ): Promise<IPersonIdentityMismatch | null> {
        const rows = await this.databaseService.client
            .update(personIdentityMismatchTable)
            .set({ resolvedAt: new Date(), resolvedBy, dismissed })
            .where(
                and(
                    eq(personIdentityMismatchTable.id, id),
                    isNull(personIdentityMismatchTable.resolvedAt),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }
}
