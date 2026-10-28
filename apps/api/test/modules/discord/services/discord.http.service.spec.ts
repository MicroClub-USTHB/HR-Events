import type { DiscordDomain } from '@modules/discord/domains/discord.domain';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordHttpService } from '@modules/discord/services/discord.http.service';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

const eventId = 'c0d7c0d7-4a01-4f6a-81a5-5df3d31f2347';

const discord: IDiscord = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    eventId,
    guildId: '900000000000000001',
    inviteUrl: null,
    categoryId: null,
    scheduledEventId: null,
    resources: { channels: [], roles: [] },
    provisionedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const wire = {
    eventId,
    guildId: '900000000000000001',
    inviteUrl: null,
    categoryId: null,
    scheduledEventId: null,
    provisionedAt: null,
    channels: [],
    roles: [],
};

describe('DiscordHttpService', () => {
    const domain = {
        getOneByEventId: vi.fn(),
        link: vi.fn(),
        unlink: vi.fn(),
    };
    const service = new DiscordHttpService(
        domain as unknown as DiscordDomain,
        new DiscordUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('answers none for an event with no Discord', async () => {
        domain.getOneByEventId.mockResolvedValue(null);

        await expect(service.getOneByEventId({ eventId })).resolves.toEqual({
            data: null,
        });
    });

    it('returns the Discord state of an event', async () => {
        domain.getOneByEventId.mockResolvedValue(discord);

        await expect(service.getOneByEventId({ eventId })).resolves.toEqual({
            data: wire,
        });
    });

    it('links an event and returns its state', async () => {
        domain.link.mockResolvedValue(discord);
        const body = { guildId: '900000000000000001' };

        await expect(service.link({ eventId }, body)).resolves.toEqual({
            data: wire,
        });
        expect(domain.link).toHaveBeenCalledWith(eventId, body);
    });

    it('unlinks an event and returns the removed state', async () => {
        domain.unlink.mockResolvedValue(discord);

        await expect(service.unlink({ eventId })).resolves.toEqual({
            data: wire,
        });
    });
});
