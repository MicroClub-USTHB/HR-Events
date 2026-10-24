import type { PaginationService } from '@common/pagination/services/pagination.service';
import type { DiscordDomain } from '@modules/discord/domains/discord.domain';
import type { IDiscord } from '@modules/discord/interfaces/discord.interface';
import { DiscordHttpService } from '@modules/discord/services/discord.http.service';
import { DiscordUtil } from '@modules/discord/utils/discord.util';

describe('DiscordHttpService', () => {
    const discordDomain = { getListOffsetByStaff: vi.fn() };
    const paginationService = {
        offset: vi
            .fn()
            .mockReturnValue({ page: 1, pageSize: 20, limit: 20, offset: 0 }),
    };
    const service = new DiscordHttpService(
        discordDomain as unknown as DiscordDomain,
        new DiscordUtil(),
        paginationService as unknown as PaginationService,
    );

    it('maps the domain page to response DTOs and keeps the page metadata', async () => {
        const discord = {
            id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
            name: 'Example',
        } as IDiscord;
        discordDomain.getListOffsetByStaff.mockResolvedValue({
            data: [discord],
            total: 1,
            page: 1,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 1,
            pageSize: 20,
        });

        expect(result).toEqual({
            data: [{ id: discord.id, name: 'Example' }],
            total: 1,
            page: 1,
            pageSize: 20,
        });
    });
});
