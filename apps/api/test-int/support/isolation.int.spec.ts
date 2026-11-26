import { count, eq } from 'drizzle-orm';
import type { IDatabaseClient } from '@common/database/interfaces/database.interface';
import { eventTable } from '@modules/event/tables/event.table';
import { withIsolatedDatabase } from '@testint/support/isolation';

const smokeEvent = {
    name: 'isolation-helper-smoke',
    startsAt: new Date('2026-01-01T10:00:00Z'),
    endsAt: new Date('2026-01-01T12:00:00Z'),
    location: 'test room',
};

async function countEventsByName(
    client: IDatabaseClient,
    name: string,
): Promise<number> {
    const rows = await client
        .select({ total: count() })
        .from(eventTable)
        .where(eq(eventTable.name, name));
    return rows[0]?.total ?? 0;
}

describe('isolation helper', () => {
    it('sees its own writes inside the callback and discards them afterwards', async () => {
        await withIsolatedDatabase(async database => {
            await database.client.insert(eventTable).values(smokeEvent);
            expect(
                await countEventsByName(database.client, smokeEvent.name),
            ).toBe(1);

            const total = await database.withTransaction(async tx => {
                const rows = await tx
                    .select({ total: count() })
                    .from(eventTable)
                    .where(eq(eventTable.name, smokeEvent.name));
                return rows[0]?.total ?? 0;
            });
            expect(total).toBe(1);
        });

        await withIsolatedDatabase(async database => {
            expect(
                await countEventsByName(database.client, smokeEvent.name),
            ).toBe(0);
        });
    });

    it('discards writes and rethrows when the callback fails', async () => {
        await expect(
            withIsolatedDatabase(async database => {
                await database.client.insert(eventTable).values(smokeEvent);
                throw new Error('callback failed on purpose');
            }),
        ).rejects.toThrow('callback failed on purpose');

        await withIsolatedDatabase(async database => {
            expect(
                await countEventsByName(database.client, smokeEvent.name),
            ).toBe(0);
        });
    });

    it('discards only the failed withTransaction writes and keeps the outer ones', async () => {
        const innerEvent = { ...smokeEvent, name: 'isolation-helper-inner' };

        await withIsolatedDatabase(async database => {
            await database.client.insert(eventTable).values(smokeEvent);

            await expect(
                database.withTransaction(async tx => {
                    await tx.insert(eventTable).values(innerEvent);
                    throw new Error('inner failed on purpose');
                }),
            ).rejects.toThrow('inner failed on purpose');

            expect(
                await countEventsByName(database.client, smokeEvent.name),
            ).toBe(1);
            expect(
                await countEventsByName(database.client, innerEvent.name),
            ).toBe(0);

            const total = await database.withTransaction(async tx => {
                const rows = await tx
                    .select({ total: count() })
                    .from(eventTable)
                    .where(eq(eventTable.name, smokeEvent.name));
                return rows[0]?.total ?? 0;
            });
            expect(total).toBe(1);
        });

        await withIsolatedDatabase(async database => {
            expect(
                await countEventsByName(database.client, smokeEvent.name),
            ).toBe(0);
        });
    });
});
