import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

const discord: IDiscord = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    eventId: 'c0d7c0d7-4a01-4f6a-81a5-5df3d31f2347',
    guildId: '900000000000000001',
    inviteUrl: null,
    categoryId: null,
    scheduledEventId: null,
    resources: { categories: [], roles: [] },
    provisionedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('DiscordUtil', () => {
    const util = new DiscordUtil();

    it('maps a freshly linked event', () => {
        expect(util.mapDto(discord)).toStrictEqual({
            eventId: discord.eventId,
            guildId: '900000000000000001',
            inviteUrl: null,
            categoryId: null,
            scheduledEventId: null,
            provisionedAt: null,
            categories: [],
            roles: [],
        });
    });

    it('maps a provisioned event with its created ids', () => {
        const result = util.mapDto({
            ...discord,
            inviteUrl: 'https://discord.gg/abc123',
            categoryId: '910000000000000002',
            scheduledEventId: '920000000000000001',
            resources: {
                categories: [
                    {
                        name: 'Hack',
                        id: '910000000000000002',
                        channels: [
                            { name: 'general', id: 'chan-1', type: 'text' },
                        ],
                    },
                ],
                roles: [{ name: 'staff', id: 'role-1' }],
            },
            provisionedAt: new Date('2026-11-25T10:00:00Z'),
        });

        expect(result).toMatchObject({
            inviteUrl: 'https://discord.gg/abc123',
            categoryId: '910000000000000002',
            scheduledEventId: '920000000000000001',
            provisionedAt: '2026-11-25T10:00:00.000Z',
            categories: [
                {
                    name: 'Hack',
                    id: '910000000000000002',
                    channels: [{ name: 'general', id: 'chan-1', type: 'text' }],
                },
            ],
            roles: [{ name: 'staff', id: 'role-1' }],
        });
    });

    describe('resolveName', () => {
        it('replaces the event token wherever it appears', () => {
            expect(
                util.resolveName('{event} staff - {event}', 'Hackathon'),
            ).toBe('Hackathon staff - Hackathon');
        });

        it('leaves a name with no token as it is', () => {
            expect(util.resolveName('general', 'Hackathon')).toBe('general');
        });

        it('cuts a name to the Discord limit', () => {
            const result = util.resolveName('{event}', 'x'.repeat(150));

            expect(result).toHaveLength(100);
        });
    });

    describe('buildIdempotencyKey', () => {
        const ids = { eventId: discord.eventId, guildId: discord.guildId };

        it('is stable for the same event, server, kind and item', () => {
            expect(util.buildIdempotencyKey(ids, 'channel', 'general')).toBe(
                util.buildIdempotencyKey(ids, 'channel', 'general'),
            );
        });

        it('differs per item, kind and server', () => {
            const keys = new Set([
                util.buildIdempotencyKey(ids, 'channel', 'general'),
                util.buildIdempotencyKey(ids, 'channel', 'help'),
                util.buildIdempotencyKey(ids, 'role', 'general'),
                util.buildIdempotencyKey(
                    { ...ids, guildId: '900000000000000002' },
                    'channel',
                    'general',
                ),
            ]);

            expect(keys.size).toBe(4);
        });

        it('stays within the 128 characters MCID accepts, whatever the name', () => {
            const key = util.buildIdempotencyKey(
                ids,
                'scheduled-event',
                'n'.repeat(100),
            );

            expect(key.length).toBeLessThanOrEqual(128);
        });

        it('has no item part for a one-off kind', () => {
            expect(util.buildIdempotencyKey(ids, 'category')).toBe(
                `${ids.eventId}:${ids.guildId}:category`,
            );
        });
    });
});
