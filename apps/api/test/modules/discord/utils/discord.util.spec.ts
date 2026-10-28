import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

const discord: IDiscord = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    eventId: 'c0d7c0d7-4a01-4f6a-81a5-5df3d31f2347',
    guildId: '900000000000000001',
    inviteUrl: null,
    categoryId: null,
    scheduledEventId: null,
    resources: { channels: [], roles: [] },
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
            channels: [],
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
                channels: [{ name: 'general', id: 'chan-1' }],
                roles: [{ name: 'staff', id: 'role-1' }],
            },
            provisionedAt: new Date('2026-11-25T10:00:00Z'),
        });

        expect(result).toMatchObject({
            inviteUrl: 'https://discord.gg/abc123',
            categoryId: '910000000000000002',
            scheduledEventId: '920000000000000001',
            provisionedAt: '2026-11-25T10:00:00.000Z',
            channels: [{ name: 'general', id: 'chan-1' }],
            roles: [{ name: 'staff', id: 'role-1' }],
        });
    });
});
