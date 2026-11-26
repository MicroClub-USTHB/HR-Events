import type { IDatabaseClient } from '@common/database/interfaces/database.interface';
import { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';
import { eventTable } from '@modules/event/tables/event.table';

/**
 * Queues every non-archived event that has no MultiAi outbox row yet, so the
 * worker delivers it. Safe to run any number of times. Returns the rows added.
 */
export async function backfillMultiaiOutbox(
    database: IDatabaseClient,
): Promise<number> {
    const events = await database
        .select({ id: eventTable.id, archivedAt: eventTable.archivedAt })
        .from(eventTable);
    const queued = new Set(
        (
            await database
                .select({ eventId: eventMultiaiOutboxTable.eventId })
                .from(eventMultiaiOutboxTable)
        ).map(row => row.eventId),
    );

    const missing = events
        .filter(event => event.archivedAt === null && !queued.has(event.id))
        .map(event => ({ eventId: event.id }));
    if (!missing.length) {
        return 0;
    }

    const rows = await database
        .insert(eventMultiaiOutboxTable)
        .values(missing)
        .onConflictDoNothing({ target: eventMultiaiOutboxTable.eventId })
        .returning({ id: eventMultiaiOutboxTable.id });

    return rows.length;
}
