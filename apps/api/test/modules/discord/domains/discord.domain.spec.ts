import { DiscordDomain } from '@modules/discord/domains/discord.domain';
import { DiscordNotFoundException } from '@modules/discord/exceptions/discord.not-found.exception';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import type { DiscordRepository } from '@modules/discord/repositories/discord.repository';

const discord: IDiscord = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    name: 'Example',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

describe('DiscordDomain', () => {
    const discordRepository = {
        findWithPaginationOffsetByStaff: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
    };
    const domain = new DiscordDomain(
        discordRepository as unknown as DiscordRepository,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('returns the discord when it exists', async () => {
        discordRepository.findOneById.mockResolvedValue(discord);

        await expect(domain.getOneById(discord.id)).resolves.toBe(discord);
    });

    it('throws DiscordNotFoundException when the discord is missing', async () => {
        discordRepository.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById(discord.id)).rejects.toBeInstanceOf(
            DiscordNotFoundException,
        );
    });

    it('creates through the repository', async () => {
        discordRepository.create.mockResolvedValue(discord);

        await expect(domain.create({ name: 'Example' })).resolves.toBe(discord);
    });
});
