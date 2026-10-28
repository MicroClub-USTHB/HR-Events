import { PaginationService } from '@common/pagination/services/pagination.service';
import type { DiscordLayoutDomain } from '@modules/discord/domains/discord.layout.domain';
import type { IDiscordLayout } from '@modules/discord/interfaces/discord.layout.interface';
import { DiscordLayoutHttpService } from '@modules/discord/services/discord.layout.http.service';
import { DiscordLayoutUtil } from '@modules/discord/utils/discord.layout.util';

const dto = {
    name: 'Hackathon',
    definition: {
        categories: [
            {
                name: '{event}',

                channels: [{ name: 'general', type: 'text' as const }],
            },
        ],
        roles: [],
    },
};

const layout: IDiscordLayout = {
    id: '93af3f5f-4a01-4f6a-81a5-5df3d31f2347',
    ...dto,
    updatedBy: '123456789012345678',
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
};

const wire = {
    id: layout.id,
    ...dto,
    updatedBy: '123456789012345678',
    updatedAt: '2026-10-01T00:00:00.000Z',
};

describe('DiscordLayoutHttpService', () => {
    const domain = {
        getListOffsetByStaff: vi.fn(),
        getOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        deleteOneById: vi.fn(),
    };
    const service = new DiscordLayoutHttpService(
        domain as unknown as DiscordLayoutDomain,
        new DiscordLayoutUtil(),
        new PaginationService(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('maps the page and keeps its paging metadata', async () => {
        domain.getListOffsetByStaff.mockResolvedValue({
            data: [layout],
            total: 41,
            page: 3,
            pageSize: 20,
        });

        const result = await service.getListOffsetByStaff({
            page: 3,
            pageSize: 20,
        });

        expect(result).toStrictEqual({
            data: [wire],
            total: 41,
            page: 3,
            pageSize: 20,
        });
        expect(domain.getListOffsetByStaff).toHaveBeenCalledWith(
            expect.objectContaining({ limit: 20, offset: 40 }),
        );
    });

    it('returns one layout', async () => {
        domain.getOneById.mockResolvedValue(layout);

        await expect(service.getOneById({ id: layout.id })).resolves.toEqual({
            data: wire,
        });
    });

    it('creates a layout for the signed-in member', async () => {
        domain.create.mockResolvedValue(layout);

        const result = await service.create(dto, '123456789012345678');

        expect(result).toEqual({ data: wire });
        expect(domain.create).toHaveBeenCalledWith(dto, '123456789012345678');
    });

    it('updates a layout for the signed-in member', async () => {
        domain.update.mockResolvedValue(layout);

        const result = await service.update(
            { id: layout.id },
            dto,
            '123456789012345678',
        );

        expect(result).toEqual({ data: wire });
        expect(domain.update).toHaveBeenCalledWith(
            layout.id,
            dto,
            '123456789012345678',
        );
    });

    it('returns the deleted layout', async () => {
        domain.deleteOneById.mockResolvedValue(layout);

        await expect(service.delete({ id: layout.id })).resolves.toEqual({
            data: wire,
        });
    });
});
