import { Injectable } from '@nestjs/common';
import { asc, eq, inArray, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import { EnumEventMultiaiOutboxStatus } from '@modules/event/enums/event.multiai-outbox-status.enum';
import type { IEventMultiaiOutbox } from '@modules/event/interfaces/event.multiai-outbox.interface';
import type { IEventMultiaiOutboxRepository } from '@modules/event/interfaces/event.multiai-outbox.repository.interface';
import { eventTable } from '@modules/event/tables/event.table';
import { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';

@Injectable()
export class EventMultiaiOutboxRepository implements IEventMultiaiOutboxRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async enqueue(eventId: string): Promise<void> {
        await this.databaseService.client
            .insert(eventMultiaiOutboxTable)
            .values({ eventId })
            .onConflictDoNothing({ target: eventMultiaiOutboxTable.eventId });
    }

    async enqueueMissing(): Promise<number> {
        const missing = await this.databaseService.client
            .select({ eventId: eventTable.id })
            .from(eventTable)
            .where(
                sql`${eventTable.archivedAt} IS NULL AND NOT EXISTS (SELECT 1 FROM ${eventMultiaiOutboxTable} o WHERE o.event_id = ${eventTable.id})`,
            );
        if (!missing.length) {
            return 0;
        }

        const rows = await this.databaseService.client
            .insert(eventMultiaiOutboxTable)
            .values(missing)
            .onConflictDoNothing({ target: eventMultiaiOutboxTable.eventId })
            .returning({ id: eventMultiaiOutboxTable.id });

        return rows.length;
    }

    async claimDue(
        limit: number,
        lockSeconds: number,
    ): Promise<IEventMultiaiOutbox[]> {
        return this.databaseService.withTransaction(async tx => {
            const rows = await tx
                .select({ id: eventMultiaiOutboxTable.id })
                .from(eventMultiaiOutboxTable)
                .where(
                    sql`${eventMultiaiOutboxTable.status} IN ('pending', 'processing')
                        AND ${eventMultiaiOutboxTable.nextAttemptAt} <= NOW()
                        AND (${eventMultiaiOutboxTable.lockedUntil} IS NULL OR ${eventMultiaiOutboxTable.lockedUntil} <= NOW())`,
                )
                .orderBy(asc(eventMultiaiOutboxTable.nextAttemptAt))
                .limit(limit)
                .for('update', { skipLocked: true });

            if (!rows.length) {
                return [];
            }

            return tx
                .update(eventMultiaiOutboxTable)
                .set({
                    lockedUntil: sql`NOW() + (${lockSeconds} * INTERVAL '1 second')`,
                    status: EnumEventMultiaiOutboxStatus.processing,
                    attempts: sql`${eventMultiaiOutboxTable.attempts} + 1`,
                    updatedAt: new Date(),
                })
                .where(
                    inArray(
                        eventMultiaiOutboxTable.id,
                        rows.map(r => r.id),
                    ),
                )
                .returning();
        });
    }

    async markSent(id: string): Promise<void> {
        await this.databaseService.client
            .update(eventMultiaiOutboxTable)
            .set({
                status: EnumEventMultiaiOutboxStatus.sent,
                sentAt: new Date(),
                lockedUntil: null,
                lastError: null,
                updatedAt: new Date(),
            })
            .where(eq(eventMultiaiOutboxTable.id, id));
    }

    async markFailed(
        id: string,
        error: string,
        nextAttemptAt: Date | null,
    ): Promise<void> {
        await this.databaseService.client
            .update(eventMultiaiOutboxTable)
            .set({
                status: nextAttemptAt
                    ? EnumEventMultiaiOutboxStatus.pending
                    : EnumEventMultiaiOutboxStatus.failed,
                lastError: error,
                ...(nextAttemptAt ? { nextAttemptAt } : {}),
                lockedUntil: null,
                updatedAt: new Date(),
            })
            .where(eq(eventMultiaiOutboxTable.id, id));
    }
}
