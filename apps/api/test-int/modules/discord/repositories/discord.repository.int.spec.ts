import type { DatabaseService } from '@common/database/services/database.service';
import { DiscordRepository } from '@modules/discord/repositories/discord.repository';
import type { ITestDatabaseService } from '@testint/support/isolation';
import { withIsolatedDatabase } from '@testint/support/isolation';

const eventId = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

function buildRepository(database: ITestDatabaseService): DiscordRepository {
    return new DiscordRepository(database as DatabaseService);
}

describe('DiscordRepository', () => {
    it('answers null for an event with no link', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            expect(await repository.findOneByEventId(eventId)).toBeNull();
        });
    });

    it('links an event with empty provisioning state', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            const linked = await repository.upsertByEventId(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });

            expect(linked).toMatchObject({
                eventId,
                guildId: '900000000000000001',
                inviteUrl: null,
                categoryId: null,
                scheduledEventId: null,
                provisionedAt: null,
                resources: { categories: [], roles: [] },
            });
        });
    });

    it('relinking the same server keeps the provisioning state', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.upsertByEventId(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });
            await repository.updateByEventId(eventId, {
                categoryId: 'cat-1',
                scheduledEventId: 'sched-1',
                resources: {
                    categories: [
                        {
                            name: 'Hack',
                            id: 'cat-1',
                            channels: [
                                { name: 'general', id: 'chan-1', type: 'text' },
                            ],
                        },
                    ],
                    roles: [],
                },
            });

            const relinked = await repository.upsertByEventId(eventId, {
                guildId: '900000000000000001',
                inviteUrl: 'https://discord.gg/abc',
            });

            expect(relinked).toMatchObject({
                inviteUrl: 'https://discord.gg/abc',
                categoryId: 'cat-1',
                scheduledEventId: 'sched-1',
                resources: {
                    categories: [
                        {
                            name: 'Hack',
                            id: 'cat-1',
                            channels: [
                                { name: 'general', id: 'chan-1', type: 'text' },
                            ],
                        },
                    ],
                    roles: [],
                },
            });
        });
    });

    it('linking another server forgets what was created in the old one', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.upsertByEventId(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });
            await repository.updateByEventId(eventId, {
                categoryId: 'cat-1',
                scheduledEventId: 'sched-1',
                resources: {
                    categories: [
                        {
                            name: 'Hack',
                            id: 'cat-1',
                            channels: [
                                { name: 'general', id: 'chan-1', type: 'text' },
                            ],
                        },
                    ],
                    roles: [],
                },
            });

            const relinked = await repository.upsertByEventId(eventId, {
                guildId: '900000000000000002',
                inviteUrl: null,
            });

            expect(relinked).toMatchObject({
                guildId: '900000000000000002',
                categoryId: null,
                scheduledEventId: null,
                provisionedAt: null,
                resources: { categories: [], roles: [] },
            });
        });
    });

    it('patches only the given provisioning fields', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.upsertByEventId(eventId, {
                guildId: '900000000000000001',
                inviteUrl: 'https://discord.gg/abc',
            });
            const provisionedAt = new Date('2026-11-25T10:00:00.000Z');

            const patched = await repository.updateByEventId(eventId, {
                categoryId: 'cat-1',
                resources: {
                    categories: [
                        {
                            name: 'Hack',
                            id: 'cat-1',
                            channels: [
                                { name: 'general', id: 'chan-1', type: 'text' },
                            ],
                        },
                    ],
                    roles: [],
                },
                provisionedAt,
            });

            expect(patched).toMatchObject({
                inviteUrl: 'https://discord.gg/abc',
                categoryId: 'cat-1',
                resources: {
                    categories: [
                        {
                            name: 'Hack',
                            id: 'cat-1',
                            channels: [
                                { name: 'general', id: 'chan-1', type: 'text' },
                            ],
                        },
                    ],
                    roles: [],
                },
                provisionedAt,
            });
        });
    });

    it('answers null when patching or deleting an event with no link', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);

            expect(
                await repository.updateByEventId(eventId, {
                    categoryId: 'cat-1',
                }),
            ).toBeNull();
            expect(await repository.deleteOneByEventId(eventId)).toBeNull();
        });
    });

    it('deletes the link', async () => {
        await withIsolatedDatabase(async database => {
            const repository = buildRepository(database);
            await repository.upsertByEventId(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });

            const deleted = await repository.deleteOneByEventId(eventId);

            expect(deleted?.eventId).toBe(eventId);
            expect(await repository.findOneByEventId(eventId)).toBeNull();
        });
    });
});
