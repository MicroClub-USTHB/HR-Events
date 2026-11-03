import type { DiscordProvisionDomain } from '@modules/discord/domains/discord.provision.domain';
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
    resources: { categories: [], roles: [] },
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
    categories: [],
    roles: [],
};

describe('DiscordHttpService', () => {
    const domain = {
        getOneByEventId: vi.fn(),
        link: vi.fn(),
        unlink: vi.fn(),
    };
    const provisionDomain = {
        provision: vi.fn(),
        createScheduledEvent: vi.fn(),
    };
    const service = new DiscordHttpService(
        domain as unknown as DiscordDomain,
        provisionDomain as unknown as DiscordProvisionDomain,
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

    it('provisions an event from a layout template', async () => {
        provisionDomain.provision.mockResolvedValue(discord);
        const layoutTemplateId = '2c71c0d7-4a01-4f6a-81a5-5df3d31f2347';

        await expect(
            service.provision({ eventId }, { layoutTemplateId }),
        ).resolves.toEqual({ data: wire });
        expect(provisionDomain.provision).toHaveBeenCalledWith(
            eventId,
            layoutTemplateId,
        );
    });

    it('creates the scheduled event and returns the state', async () => {
        provisionDomain.createScheduledEvent.mockResolvedValue(discord);

        await expect(
            service.createScheduledEvent({ eventId }),
        ).resolves.toEqual({ data: wire });
        expect(provisionDomain.createScheduledEvent).toHaveBeenCalledWith(
            eventId,
        );
    });
});
