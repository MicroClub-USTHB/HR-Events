import { backfillMultiaiOutbox } from '@migration/multiai-outbox.util';
import { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';
import { eventTable } from '@modules/event/tables/event.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

async function buildEvent(
    database: ITestDatabaseService,
    archived = false,
): Promise<string> {
    const [row] = await database.client
        .insert(eventTable)
        .values({
            name: 'hackathon',
            startsAt: new Date('2026-03-01T10:00:00.000Z'),
            endsAt: new Date('2026-03-01T12:00:00.000Z'),
            location: 'room',
            archivedAt: archived ? new Date() : null,
        })
        .returning({ id: eventTable.id });

    return (row as { id: string }).id;
}

describe('multiai outbox backfill', () => {
    it('queues every non-archived event that has no row, once', async () => {
        await withIsolatedDatabase(async database => {
            const queued = await buildEvent(database);
            const missing = await buildEvent(database);
            await buildEvent(database, true);
            await database.client
                .insert(eventMultiaiOutboxTable)
                .values({ eventId: queued });

            expect(await backfillMultiaiOutbox(database.client)).toBe(1);
            expect(await backfillMultiaiOutbox(database.client)).toBe(0);

            const rows = await database.client
                .select()
                .from(eventMultiaiOutboxTable);
            expect(rows.map(r => r.eventId).sort()).toEqual(
                [queued, missing].sort(),
            );
        });
    });

    it('does nothing when there are no events', async () => {
        await withIsolatedDatabase(async database => {
            expect(await backfillMultiaiOutbox(database.client)).toBe(0);
        });
    });
});
