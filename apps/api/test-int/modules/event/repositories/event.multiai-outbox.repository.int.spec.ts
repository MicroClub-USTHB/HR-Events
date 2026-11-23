import { describe, expect, it } from 'vitest';
import type { DatabaseService } from '@common/database/services/database.service';
import { EventMultiaiOutboxRepository } from '@modules/event/repositories/event.multiai-outbox.repository';
import { eventMultiaiOutboxTable } from '@modules/event/tables/event.multiai-outbox.table';
import { eventTable } from '@modules/event/tables/event.table';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

async function enqueue(
    database: ITestDatabaseService,
    eventId: string,
): Promise<void> {
    await database.client
        .insert(eventMultiaiOutboxTable)
        .values({ eventId })
        .onConflictDoNothing();
}

function build(database: ITestDatabaseService): EventMultiaiOutboxRepository {
    return new EventMultiaiOutboxRepository(database as DatabaseService);
}

async function buildEvent(database: ITestDatabaseService): Promise<string> {
    const [row] = await database.client
        .insert(eventTable)
        .values({
            name: 'hackathon',
            startsAt: new Date('2026-03-01T10:00:00.000Z'),
            endsAt: new Date('2026-03-01T12:00:00.000Z'),
            location: 'room',
        })
        .returning({ id: eventTable.id });

    return (row as { id: string }).id;
}

describe('EventMultiaiOutboxRepository (integration)', () => {
    it('enqueue twice for one event keeps a single row', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const eventId = await buildEvent(database);

            await enqueue(database, eventId);
            await enqueue(database, eventId);

            const rows = await repository.claimDue(10, 60);
            expect(rows).toHaveLength(1);
            expect(rows[0]?.eventId).toBe(eventId);
            expect(rows[0]?.attempts).toBe(1);
        });
    });

    it('claimDue skips locked, sent and future rows', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            const a = await buildEvent(database);
            const b = await buildEvent(database);
            const c = await buildEvent(database);
            await enqueue(database, a);
            await enqueue(database, b);
            await enqueue(database, c);

            const first = await repository.claimDue(10, 60);
            expect(first).toHaveLength(3);
            // all three are now locked
            expect(await repository.claimDue(10, 60)).toHaveLength(0);

            const [rowA, rowB, rowC] = [a, b, c].map(id =>
                first.find(r => r.eventId === id)!,
            );
            await repository.markSent(rowA!.id);
            await repository.markFailed(
                rowB!.id,
                'boom',
                new Date(Date.now() + 3_600_000),
            );
            await repository.markFailed(rowC!.id, 'boom', new Date(0));

            const next = await repository.claimDue(10, 60);
            expect(next.map(r => r.eventId)).toEqual([c]);
            expect(next[0]?.attempts).toBe(2);
        });
    });

    it('markFailed with no retry time is terminal', async () => {
        await withIsolatedDatabase(async database => {
            const repository = build(database);
            await enqueue(database, await buildEvent(database));
            const [row] = await repository.claimDue(10, 60);

            await repository.markFailed(row!.id, 'gave up', null);

            expect(await repository.claimDue(10, 0)).toHaveLength(0);
        });
    });
});
