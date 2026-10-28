import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import { DiscordAlreadyProvisionedException } from '@modules/discord/exceptions/discord.already-provisioned.exception';
import { DiscordNotFoundException } from '@modules/discord/exceptions/discord.not-found.exception';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import type { DiscordRepository } from '@modules/discord/repositories/discord.repository';
import type { EventDomain } from '@modules/event/domains/event.domain';
import { EventNotFoundException } from '@modules/event/exceptions/event.not-found.exception';

const eventId = 'c0d7c0d7-4a01-4f6a-81a5-5df3d31f2347';

const discord: IDiscord = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    eventId,
    guildId: '900000000000000001',
    inviteUrl: 'https://discord.gg/abc',
    categoryId: null,
    scheduledEventId: null,
    resources: { categories: [], roles: [] },
    provisionedAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('DiscordDomain', () => {
    const repository = {
        findOneByEventId: vi.fn(),
        upsertByEventId: vi.fn(),
        deleteOneByEventId: vi.fn(),
    };
    const eventDomain = { getOneById: vi.fn() };
    const domain = new DiscordDomain(
        repository as unknown as DiscordRepository,
        eventDomain as unknown as EventDomain,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('getOneByEventId', () => {
        it('answers null for an event with no link', async () => {
            repository.findOneByEventId.mockResolvedValue(null);

            await expect(domain.getOneByEventId(eventId)).resolves.toBeNull();
        });

        it('returns the link', async () => {
            repository.findOneByEventId.mockResolvedValue(discord);

            await expect(domain.getOneByEventId(eventId)).resolves.toBe(
                discord,
            );
        });

        it('rejects an unknown event without reading the link', async () => {
            eventDomain.getOneById.mockRejectedValue(
                new EventNotFoundException(),
            );

            await expect(
                domain.getOneByEventId(eventId),
            ).rejects.toBeInstanceOf(EventNotFoundException);
            expect(repository.findOneByEventId).not.toHaveBeenCalled();
        });
    });

    describe('link', () => {
        it('links an event that has none', async () => {
            repository.findOneByEventId.mockResolvedValue(null);
            repository.upsertByEventId.mockResolvedValue(discord);

            await expect(
                domain.link(eventId, {
                    guildId: '900000000000000001',
                    inviteUrl: 'https://discord.gg/abc',
                }),
            ).resolves.toBe(discord);
            expect(repository.upsertByEventId).toHaveBeenCalledWith(eventId, {
                guildId: '900000000000000001',
                inviteUrl: 'https://discord.gg/abc',
            });
        });

        it('stores no invite when none is given and none exists', async () => {
            repository.findOneByEventId.mockResolvedValue(null);
            repository.upsertByEventId.mockResolvedValue(discord);

            await domain.link(eventId, { guildId: '900000000000000001' });

            expect(repository.upsertByEventId).toHaveBeenCalledWith(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });
        });

        it('keeps the stored invite when the body omits it', async () => {
            repository.findOneByEventId.mockResolvedValue(discord);
            repository.upsertByEventId.mockResolvedValue(discord);

            await domain.link(eventId, { guildId: '900000000000000001' });

            expect(repository.upsertByEventId).toHaveBeenCalledWith(eventId, {
                guildId: '900000000000000001',
                inviteUrl: 'https://discord.gg/abc',
            });
        });

        it('clears the invite when the body sends null', async () => {
            repository.findOneByEventId.mockResolvedValue(discord);
            repository.upsertByEventId.mockResolvedValue(discord);

            await domain.link(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });

            expect(repository.upsertByEventId).toHaveBeenCalledWith(eventId, {
                guildId: '900000000000000001',
                inviteUrl: null,
            });
        });

        it('refuses another server once the event is provisioned', async () => {
            repository.findOneByEventId.mockResolvedValue({
                ...discord,
                provisionedAt: new Date('2026-11-25T10:00:00Z'),
            });

            await expect(
                domain.link(eventId, { guildId: '900000000000000002' }),
            ).rejects.toBeInstanceOf(DiscordAlreadyProvisionedException);
            expect(repository.upsertByEventId).not.toHaveBeenCalled();
        });

        it('lets a provisioned event refresh its link to the same server', async () => {
            repository.findOneByEventId.mockResolvedValue({
                ...discord,
                provisionedAt: new Date('2026-11-25T10:00:00Z'),
            });
            repository.upsertByEventId.mockResolvedValue(discord);

            await expect(
                domain.link(eventId, { guildId: '900000000000000001' }),
            ).resolves.toBe(discord);
        });

        it('rejects an unknown event without writing', async () => {
            eventDomain.getOneById.mockRejectedValue(
                new EventNotFoundException(),
            );

            await expect(
                domain.link(eventId, { guildId: '900000000000000001' }),
            ).rejects.toBeInstanceOf(EventNotFoundException);
            expect(repository.upsertByEventId).not.toHaveBeenCalled();
        });
    });

    describe('unlink', () => {
        it('removes the link and returns it', async () => {
            repository.deleteOneByEventId.mockResolvedValue(discord);

            await expect(domain.unlink(eventId)).resolves.toBe(discord);
        });

        it('rejects an event that has no link', async () => {
            repository.deleteOneByEventId.mockResolvedValue(null);

            await expect(domain.unlink(eventId)).rejects.toBeInstanceOf(
                DiscordNotFoundException,
            );
        });
    });
});
